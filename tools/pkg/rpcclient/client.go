package rpcclient

import (
	"bytes"
	"crypto/tls"
	"crypto/x509"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"strings"
	"time"
)

const (
	DefaultDeployer = "g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr"
	TotalBps        = int64(10_000)
)

// Network defines RPC failover endpoints and deployed Vigil realm paths.
type Network struct {
	Name        string
	ChainID     string
	RPCs        []string
	VigilPkg    string
	PulsePkg    string
	TreasuryPkg string
	GnowebBase  string
}

// GetNetwork returns the configured network preset ("onyx" or "mainnet").
func GetNetwork(name, deployer string) (Network, error) {
	if deployer == "" {
		deployer = DefaultDeployer
	}
	switch strings.ToLower(strings.TrimSpace(name)) {
	case "mainnet", "gnoland-1":
		return Network{
			Name:    "mainnet",
			ChainID: "gnoland-1",
			RPCs:    []string{"https://rpc.gno.land"},
			VigilPkg:    "gno.land/r/" + deployer + "/vigil/v2",
			PulsePkg:    "gno.land/p/" + deployer + "/vigil/pulse",
			TreasuryPkg: "gno.land/r/" + deployer + "/treasury/v1",
			GnowebBase:  "https://gno.land",
		}, nil
	case "onyx", "onyx-1", "":
		return Network{
			Name:    "onyx",
			ChainID: "onyx-1",
			RPCs: []string{
				"https://gno.rpc.testnet.cumulo.me",
				"https://gnoland-testnet-rpc.itrocket.net",
				"https://rpc.onyx.testnets.gno.land",
			},
			VigilPkg:    "gno.land/r/" + deployer + "/vigil/v2",
			PulsePkg:    "gno.land/p/" + deployer + "/vigil/pulse",
			TreasuryPkg: "gno.land/r/" + deployer + "/treasury/v1",
			GnowebBase:  "https://onyx.testnets.gno.land",
		}, nil
	default:
		return Network{}, fmt.Errorf("unknown network %q (use onyx or mainnet)", name)
	}
}

type ProtocolStats struct {
	TotalVaultsCreated    uint64 `json:"totalVaultsCreated"`
	TotalVaultsSettled    uint64 `json:"totalVaultsSettled"`
	TotalVaultsClosed     uint64 `json:"totalVaultsClosed"`
	TotalValueLockedUgnot int64  `json:"totalValueLockedUgnot"`
	TotalDistributedUgnot int64  `json:"totalDistributedUgnot"`
	TotalKeeperPaidUgnot  int64  `json:"totalKeeperPaidUgnot"`
	TotalCheckIns         uint64 `json:"totalCheckIns"`
	TotalVetoes           uint64 `json:"totalVetoes"`
	ChainTimeUnix         int64  `json:"chainTimeUnix"`
}

type Heir struct {
	Addr string `json:"addr"`
	Bps  int64  `json:"bps"`
}

type Vault struct {
	ID                    uint64 `json:"id"`
	Title                 string `json:"title"`
	Status                string `json:"status"`
	ProgressPct           int    `json:"progressPct"`
	RemainingSec          int64  `json:"remainingSec"`
	Owner                 string `json:"owner"`
	Guardian              string `json:"guardian"`
	GuardianUsed          bool   `json:"guardianUsed"`
	BalanceUgnot          int64  `json:"balanceUgnot"`
	TotalDepositedUgnot   int64  `json:"totalDepositedUgnot"`
	HeartbeatSec          int64  `json:"heartbeatSec"`
	GraceSec              int64  `json:"graceSec"`
	EffectiveGraceSec     int64  `json:"effectiveGraceSec"`
	KeeperBps             int64  `json:"keeperBps"`
	LastCheckIn           int64  `json:"lastCheckIn"`
	HeartbeatDeadline     int64  `json:"heartbeatDeadline"`
	GraceStartedAt        int64  `json:"graceStartedAt"`
	GraceDeadline         int64  `json:"graceDeadline"`
	GraceTriggeredBy      string `json:"graceTriggeredBy"`
	HasCapsule            bool   `json:"hasCapsule"`
	CapsuleBytes          int    `json:"capsuleBytes"`
	Heirs                 []Heir `json:"heirs"`
}

// Client queries Tendermint2 ABCI RPC endpoints with automatic validator failover.
type Client struct {
	Net  Network
	HTTP *http.Client
}

func New(net Network) *Client {
	tr := http.DefaultTransport.(*http.Transport).Clone()
	if caFile := os.Getenv("SSL_CERT_FILE"); caFile != "" {
		if pemBytes, err := os.ReadFile(caFile); err == nil {
			pool, err := x509.SystemCertPool()
			if err != nil || pool == nil {
				pool = x509.NewCertPool()
			}
			if pool.AppendCertsFromPEM(pemBytes) {
				tr.TLSClientConfig = &tls.Config{RootCAs: pool}
			}
		}
	}
	return &Client{
		Net:  net,
		HTTP: &http.Client{Timeout: 8 * time.Second, Transport: tr},
	}
}

func (c *Client) getWithFailover(pathAndQuery string) ([]byte, string, error) {
	var lastErr error
	for _, base := range c.Net.RPCs {
		resp, err := c.HTTP.Get(base + pathAndQuery)
		if err != nil {
			lastErr = err
			continue
		}
		body, readErr := io.ReadAll(resp.Body)
		resp.Body.Close()
		if readErr != nil {
			lastErr = readErr
			continue
		}
		if resp.StatusCode == http.StatusOK {
			return body, base, nil
		}
		lastErr = fmt.Errorf("rpc %s returned HTTP %d", base, resp.StatusCode)
	}
	if lastErr == nil {
		lastErr = errors.New("no RPC endpoints configured")
	}
	return nil, "", lastErr
}

// LatestHeight returns the latest block height and the healthy RPC URL that answered.
func (c *Client) LatestHeight() (string, string, error) {
	body, used, err := c.getWithFailover("/status")
	if err != nil {
		return "", "", err
	}
	var parsed struct {
		Result struct {
			SyncInfo struct {
				LatestBlockHeight string `json:"latest_block_height"`
			} `json:"sync_info"`
		} `json:"result"`
	}
	if err := json.Unmarshal(body, &parsed); err != nil {
		return "", used, err
	}
	return parsed.Result.SyncInfo.LatestBlockHeight, used, nil
}

// QueryEval evaluates a read-only Gno expression returning a string via vm/qeval.
func (c *Client) QueryEval(pkgPath, expr string) (string, string, error) {
	dataHex := "0x" + hex.EncodeToString([]byte(pkgPath+"."+expr))
	q := `/abci_query?path=%22vm/qeval%22&data=` + dataHex
	body, used, err := c.getWithFailover(q)
	if err != nil {
		return "", "", err
	}
	var parsed struct {
		Result struct {
			Response struct {
				Data  string `json:"Data"`
				Log   string `json:"Log"`
				Error any    `json:"Error"`
			} `json:"response"`
		} `json:"result"`
	}
	if err := json.Unmarshal(body, &parsed); err != nil {
		return "", used, err
	}
	resp := parsed.Result.Response
	if resp.Error != nil || resp.Data == "" || strings.Contains(resp.Log, "not found") || strings.Contains(resp.Log, "not available") {
		msg := resp.Log
		if msg == "" {
			msg = "realm not enabled yet (pending GPAS)"
		}
		return "", used, errors.New(msg)
	}
	raw, err := base64.StdEncoding.DecodeString(resp.Data)
	if err != nil {
		return "", used, err
	}
	return UnwrapGnoString(string(raw)), used, nil
}

// UnwrapGnoString converts `("{\"a\":1}" string)` into `{"a":1}`.
func UnwrapGnoString(raw string) string {
	trimmed := strings.TrimSpace(raw)
	start := strings.IndexByte(trimmed, '"')
	end := strings.LastIndexByte(trimmed, '"')
	if start == -1 || end <= start {
		return trimmed
	}
	var out string
	if err := json.Unmarshal([]byte(trimmed[start:end+1]), &out); err != nil {
		return trimmed[start+1 : end]
	}
	return out
}

func (c *Client) Stats() (ProtocolStats, string, error) {
	raw, used, err := c.QueryEval(c.Net.VigilPkg, "StatsJSON()")
	if err != nil {
		return ProtocolStats{}, used, err
	}
	var st ProtocolStats
	return st, used, json.Unmarshal([]byte(raw), &st)
}

func (c *Client) ListVaults(offset, limit int) ([]Vault, string, error) {
	raw, used, err := c.QueryEval(c.Net.VigilPkg, fmt.Sprintf("ListVaultsJSON(%d, %d)", offset, limit))
	if err != nil {
		return nil, used, err
	}
	var list []Vault
	return list, used, json.Unmarshal([]byte(raw), &list)
}

// PayoutSimulation mirrors p/vigil/pulse.ComputePayouts (zero-dust, overflow-safe).
type PayoutSimulation struct {
	BalanceUgnot       int64           `json:"balanceUgnot"`
	KeeperBps          int64           `json:"keeperBps"`
	KeeperBountyUgnot  int64           `json:"keeperBountyUgnot"`
	EstimatedGasUgnot  int64           `json:"estimatedGasUgnot"`
	ProfitableToKeeper bool            `json:"profitableToKeeper"`
	HeirPayouts        []HeirPayoutOut `json:"heirPayouts"`
}

type HeirPayoutOut struct {
	Addr        string `json:"addr"`
	Bps         int64  `json:"bps"`
	AmountUgnot int64  `json:"amountUgnot"`
}

func mulDivBps(amount, bps int64) int64 {
	if amount <= 0 || bps <= 0 {
		return 0
	}
	return (amount/TotalBps)*bps + ((amount%TotalBps)*bps)/TotalBps
}

// SimulatePayout computes the exact dust-free settlement plan & keeper profitability.
func SimulatePayout(balanceUgnot, keeperBps, estGasUgnot int64, heirs []Heir) (PayoutSimulation, error) {
	if balanceUgnot < 0 {
		return PayoutSimulation{}, errors.New("balance cannot be negative")
	}
	if keeperBps < 0 || keeperBps > 500 {
		return PayoutSimulation{}, errors.New("keeperBps must be 0..500")
	}
	if len(heirs) == 0 || len(heirs) > 8 {
		return PayoutSimulation{}, errors.New("heirs must have 1..8 entries")
	}
	var bpsSum int64
	for _, h := range heirs {
		if h.Bps <= 0 {
			return PayoutSimulation{}, errors.New("each heir bps must be positive")
		}
		bpsSum += h.Bps
	}
	if bpsSum != TotalBps {
		return PayoutSimulation{}, fmt.Errorf("heir bps sum must equal 10000 (got %d)", bpsSum)
	}

	bounty := mulDivBps(balanceUgnot, keeperBps)
	dist := balanceUgnot - bounty
	out := make([]HeirPayoutOut, len(heirs))
	var allocated int64
	for i, h := range heirs {
		amt := mulDivBps(dist, h.Bps)
		out[i] = HeirPayoutOut{Addr: h.Addr, Bps: h.Bps, AmountUgnot: amt}
		allocated += amt
	}
	if rem := dist - allocated; rem > 0 {
		out[0].AmountUgnot += rem
	}

	return PayoutSimulation{
		BalanceUgnot:       balanceUgnot,
		KeeperBps:          keeperBps,
		KeeperBountyUgnot:  bounty,
		EstimatedGasUgnot:  estGasUgnot,
		ProfitableToKeeper: bounty > estGasUgnot,
		HeirPayouts:        out,
	}, nil
}

// BuildGnokeyCommand generates an exact gnokey v1.8.1 CLI invocation.
func BuildGnokeyCommand(net Network, fn string, args []string, sendUgnot int64, keyName string) string {
	if keyName == "" {
		keyName = "mykey"
	}
	remote := net.RPCs[0] + ":443"
	var parts []string
	parts = append(parts, "gnokey maketx call \\")
	parts = append(parts, fmt.Sprintf("  -pkgpath %q \\", net.VigilPkg))
	parts = append(parts, fmt.Sprintf("  -func %q \\", fn))
	for _, a := range args {
		parts = append(parts, fmt.Sprintf("  -args %q \\", a))
	}
	if sendUgnot > 0 {
		parts = append(parts, fmt.Sprintf("  -send %dugnot \\", sendUgnot))
	}
	parts = append(parts, "  -gas-fee 1000000ugnot \\")
	parts = append(parts, "  -gas-wanted 20000000 \\")
	parts = append(parts, "  -max-deposit 1000000ugnot \\")
	parts = append(parts, "  -broadcast \\")
	parts = append(parts, fmt.Sprintf("  -chainid %q \\", net.ChainID))
	parts = append(parts, fmt.Sprintf("  -remote %q \\", remote))
	parts = append(parts, "  "+keyName)
	return strings.Join(parts, "\n")
}

// SendWebhookAlert sends a JSON alert payload to Discord/Slack/Generic webhook or Telegram Bot API.
func SendWebhookAlert(httpClient *http.Client, webhookURL, telegramToken, telegramChat, message string) error {
	if httpClient == nil {
		httpClient = &http.Client{Timeout: 6 * time.Second}
	}
	if webhookURL != "" {
		payload, _ := json.Marshal(map[string]string{
			"content": message,
			"text":    message,
		})
		resp, err := httpClient.Post(webhookURL, "application/json", bytes.NewReader(payload))
		if err != nil {
			return err
		}
		resp.Body.Close()
		if resp.StatusCode >= 300 {
			return fmt.Errorf("webhook returned HTTP %d", resp.StatusCode)
		}
	}
	if telegramToken != "" && telegramChat != "" {
		api := fmt.Sprintf("https://api.telegram.org/bot%s/sendMessage", telegramToken)
		form := url.Values{"chat_id": {telegramChat}, "text": {message}}
		resp, err := httpClient.PostForm(api, form)
		if err != nil {
			return err
		}
		resp.Body.Close()
		if resp.StatusCode >= 300 {
			return fmt.Errorf("telegram returned HTTP %d", resp.StatusCode)
		}
	}
	return nil
}
