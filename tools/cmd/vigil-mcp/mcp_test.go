package main

import (
	"bytes"
	"encoding/json"
	"strings"
	"testing"
)

func TestMCPInitializeListAndTools(t *testing.T) {
	srv := newServer()

	input := strings.Join([]string{
		`{"jsonrpc":"2.0","id":1,"method":"initialize","params":{}}`,
		`{"jsonrpc":"2.0","method":"notifications/initialized"}`,
		`{"jsonrpc":"2.0","id":2,"method":"tools/list"}`,
		`{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"vigil_simulate_payout","arguments":{"balance_ugnot":10000001,"keeper_bps":100,"heirs_spec":"g1a:3334,g1b:3333,g1c:3333"}}}`,
		`{"jsonrpc":"2.0","id":4,"method":"tools/call","params":{"name":"vigil_build_gnokey_cmd","arguments":{"network":"mainnet","func":"CheckInAll","key_name":"alice"}}}`,
	}, "\n") + "\n"

	var out bytes.Buffer
	if err := srv.serve(strings.NewReader(input), &out); err != nil {
		t.Fatalf("serve failed: %v", err)
	}

	lines := strings.Split(strings.TrimSpace(out.String()), "\n")
	if len(lines) != 4 {
		t.Fatalf("expected 4 responses (notification produces none), got %d:\n%s", len(lines), out.String())
	}

	// Verify tools/list exposes all 5 tools
	var listResp struct {
		Result struct {
			Tools []toolDef `json:"tools"`
		} `json:"result"`
	}
	if err := json.Unmarshal([]byte(lines[1]), &listResp); err != nil {
		t.Fatalf("unmarshal tools/list: %v", err)
	}
	if len(listResp.Result.Tools) != 5 {
		t.Fatalf("expected 5 MCP tools, got %d", len(listResp.Result.Tools))
	}

	// Verify simulate_payout returns dust-free math
	if !strings.Contains(lines[2], "100000") || !strings.Contains(lines[2], "g1a") {
		t.Fatalf("unexpected simulate response: %s", lines[2])
	}

	// Verify build_gnokey_cmd targets gnoland-1 and vigil/v3
	if !strings.Contains(lines[3], "gnoland-1") || !strings.Contains(lines[3], "vigil/v3") || !strings.Contains(lines[3], "CheckInAll") {
		t.Fatalf("unexpected gnokey cmd response: %s", lines[3])
	}
}
