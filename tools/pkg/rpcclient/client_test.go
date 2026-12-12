package rpcclient

import (
	"encoding/base64"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestUnwrapGnoString(t *testing.T) {
	raw := `("{\"totalVaultsCreated\":3}" string)`
	got := UnwrapGnoString(raw)
	if got != `{"totalVaultsCreated":3}` {
		t.Fatalf("unexpected unwrap: %q", got)
	}
}

func TestSimulatePayoutZeroDustAndProfitability(t *testing.T) {
	heirs := []Heir{
		{Addr: "g1heir1", Bps: 3333},
		{Addr: "g1heir2", Bps: 3333},
		{Addr: "g1heir3", Bps: 3334},
	}
	const bal int64 = 10_000_007
	sim, err := SimulatePayout(bal, 100, 15_000, heirs)
	if err != nil {
		t.Fatalf("SimulatePayout failed: %v", err)
	}
	if sim.KeeperBountyUgnot != 100_000 {
		t.Fatalf("expected keeper bounty 100000, got %d", sim.KeeperBountyUgnot)
	}
	if !sim.ProfitableToKeeper {
		t.Fatalf("expected profitable keeper execution")
	}
	total := sim.KeeperBountyUgnot
	for _, p := range sim.HeirPayouts {
		total += p.AmountUgnot
	}
	if total != bal {
		t.Fatalf("zero-dust invariant violated: total=%d want=%d", total, bal)
	}
}

func TestRPCFailoverSkips502Node(t *testing.T) {
	bad := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusBadGateway)
	}))
	defer bad.Close()

	good := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if strings.HasPrefix(r.URL.Path, "/status") {
			w.Write([]byte(`{"result":{"sync_info":{"latest_block_height":"1805000"}}}`))
			return
		}
		payload := base64.StdEncoding.EncodeToString([]byte(`("{\"totalVaultsCreated\":7,\"totalValueLockedUgnot\":5000000}" string)`))
		resp, _ := json.Marshal(map[string]any{
			"result": map[string]any{
				"response": map[string]any{"Data": payload},
			},
		})
		w.Write(resp)
	}))
	defer good.Close()

	net := Network{
		Name:     "onyx",
		ChainID:  "onyx-1",
		RPCs:     []string{bad.URL, good.URL},
		VigilPkg: "gno.land/r/test/vigil/v2",
	}
	c := New(net)

	h, used, err := c.LatestHeight()
	if err != nil || h != "1805000" || used != good.URL {
		t.Fatalf("failover height failed: h=%s used=%s err=%v", h, used, err)
	}
	st, _, err := c.Stats()
	if err != nil || st.TotalVaultsCreated != 7 || st.TotalValueLockedUgnot != 5_000_000 {
		t.Fatalf("stats query failed: %+v err=%v", st, err)
	}
}

func TestBuildGnokeyCommandContainsExactFlags(t *testing.T) {
	net, err := GetNetwork("mainnet", DefaultDeployer)
	if err != nil {
		t.Fatal(err)
	}
	cmd := BuildGnokeyCommand(net, "CheckInAll", nil, 0, "vigil-deployer")
	if !strings.Contains(cmd, `-func "CheckInAll"`) || !strings.Contains(cmd, `-chainid "gnoland-1"`) {
		t.Fatalf("unexpected gnokey cmd:\n%s", cmd)
	}
}
