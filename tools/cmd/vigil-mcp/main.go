package main

import (
	"bufio"
	"encoding/json"
	"fmt"
	"io"
	"os"
	"strconv"
	"strings"

	"github.com/rizkyrakhman23/vigil/tools/pkg/rpcclient"
)

const (
	serverName    = "vigil-mcp"
	serverVersion = "2.0.0"
	protoVersion  = "2024-11-05"
)

type rpcRequest struct {
	JSONRPC string          `json:"jsonrpc"`
	ID      json.RawMessage `json:"id,omitempty"`
	Method  string          `json:"method"`
	Params  json.RawMessage `json:"params,omitempty"`
}

type rpcResponse struct {
	JSONRPC string          `json:"jsonrpc"`
	ID      json.RawMessage `json:"id,omitempty"`
	Result  any             `json:"result,omitempty"`
	Error   *rpcError       `json:"error,omitempty"`
}

type rpcError struct {
	Code    int    `json:"code"`
	Message string `json:"message"`
}

type toolDef struct {
	Name        string         `json:"name"`
	Description string         `json:"description"`
	InputSchema map[string]any `json:"inputSchema"`
}

type mcpServer struct {
	clientFactory func(network, deployer string) (*rpcclient.Client, rpcclient.Network, error)
}

func newServer() *mcpServer {
	return &mcpServer{
		clientFactory: func(network, deployer string) (*rpcclient.Client, rpcclient.Network, error) {
			net, err := rpcclient.GetNetwork(network, deployer)
			if err != nil {
				return nil, rpcclient.Network{}, err
			}
			return rpcclient.New(net), net, nil
		},
	}
}

func (s *mcpServer) tools() []toolDef {
	return []toolDef{
		{
			Name:        "vigil_get_stats",
			Description: "Query live on-chain Vigil protocol statistics (vault counts, TVL, check-ins, vetoes, chain height) via Tendermint RPC failover.",
			InputSchema: map[string]any{
				"type": "object",
				"properties": map[string]any{
					"network":  map[string]any{"type": "string", "enum": []string{"onyx", "mainnet"}, "default": "onyx"},
					"deployer": map[string]any{"type": "string", "description": "Optional g1 deployer address"},
				},
			},
		},
		{
			Name:        "vigil_list_vaults",
			Description: "List active and historical Vigil dead-man's switch vaults from the live Gno.land realm.",
			InputSchema: map[string]any{
				"type": "object",
				"properties": map[string]any{
					"network": map[string]any{"type": "string", "enum": []string{"onyx", "mainnet"}, "default": "onyx"},
					"offset":  map[string]any{"type": "integer", "default": 0},
					"limit":   map[string]any{"type": "integer", "default": 20},
				},
			},
		},
		{
			Name:        "vigil_check_health",
			Description: "Audit Vigil vaults and report any SILENT (needs TriggerGrace), GRACE (anti-theft owner alert), or EXECUTABLE (ready for keeper settlement) vaults.",
			InputSchema: map[string]any{
				"type": "object",
				"properties": map[string]any{
					"network": map[string]any{"type": "string", "enum": []string{"onyx", "mainnet"}, "default": "onyx"},
				},
			},
		},
		{
			Name:        "vigil_simulate_payout",
			Description: "Compute Vigil's exact zero-dust, overflow-safe keeper bounty and heir split distribution (mirrors p/vigil/pulse.ComputePayouts).",
			InputSchema: map[string]any{
				"type":     "object",
				"required": []string{"balance_ugnot", "heirs_spec"},
				"properties": map[string]any{
					"balance_ugnot": map[string]any{"type": "integer", "description": "Vault balance in ugnot (1 GNOT = 1,000,000 ugnot)"},
					"keeper_bps":    map[string]any{"type": "integer", "default": 100, "description": "Keeper bounty in basis points (0..500)"},
					"est_gas_ugnot": map[string]any{"type": "integer", "default": 1000000},
					"heirs_spec":    map[string]any{"type": "string", "description": "Comma-separated addr:bps summing to 10000, e.g. g1bob:6000,g1carol:4000"},
				},
			},
		},
		{
			Name:        "vigil_build_gnokey_cmd",
			Description: "Generate a ready-to-paste gnokey v1.8.1 CLI command for any Vigil v2 realm function (CreateVault, CheckIn, CheckInAll, UpdateHeirs, SetGuardian, TriggerGrace, Execute, PurgeCapsule).",
			InputSchema: map[string]any{
				"type":     "object",
				"required": []string{"func"},
				"properties": map[string]any{
					"network":    map[string]any{"type": "string", "enum": []string{"onyx", "mainnet"}, "default": "onyx"},
					"func":       map[string]any{"type": "string", "description": "Vigil realm function name"},
					"args":       map[string]any{"type": "array", "items": map[string]any{"type": "string"}},
					"send_ugnot": map[string]any{"type": "integer", "default": 0},
					"key_name":   map[string]any{"type": "string", "default": "mykey"},
				},
			},
		},
	}
}

func (s *mcpServer) handle(req rpcRequest) *rpcResponse {
	switch req.Method {
	case "initialize":
		return &rpcResponse{
			JSONRPC: "2.0",
			ID:      req.ID,
			Result: map[string]any{
				"protocolVersion": protoVersion,
				"capabilities":    map[string]any{"tools": map[string]any{}},
				"serverInfo":      map[string]any{"name": serverName, "version": serverVersion},
			},
		}
	case "notifications/initialized", "initialized":
		return nil
	case "ping":
		return &rpcResponse{JSONRPC: "2.0", ID: req.ID, Result: map[string]any{}}
	case "tools/list":
		return &rpcResponse{
			JSONRPC: "2.0",
			ID:      req.ID,
			Result:  map[string]any{"tools": s.tools()},
		}
	case "tools/call":
		var params struct {
			Name      string          `json:"name"`
			Arguments json.RawMessage `json:"arguments"`
		}
		if err := json.Unmarshal(req.Params, &params); err != nil {
			return errResp(req.ID, -32602, "invalid tools/call params: "+err.Error())
		}
		text, isErr := s.callTool(params.Name, params.Arguments)
		return &rpcResponse{
			JSONRPC: "2.0",
			ID:      req.ID,
			Result: map[string]any{
				"isError": isErr,
				"content": []map[string]string{{"type": "text", "text": text}},
			},
		}
	default:
		return errResp(req.ID, -32601, "method not found: "+req.Method)
	}
}

func (s *mcpServer) callTool(name string, rawArgs json.RawMessage) (string, bool) {
	args := map[string]any{}
	if len(rawArgs) > 0 {
		_ = json.Unmarshal(rawArgs, &args)
	}
	strArg := func(k, def string) string {
		if v, ok := args[k].(string); ok && strings.TrimSpace(v) != "" {
			return strings.TrimSpace(v)
		}
		return def
	}
	intArg := func(k string, def int64) int64 {
		switch v := args[k].(type) {
		case float64:
			return int64(v)
		case int64:
			return v
		case string:
			if n, err := strconv.ParseInt(v, 10, 64); err == nil {
				return n
			}
		}
		return def
	}

	switch name {
	case "vigil_get_stats":
		client, net, err := s.clientFactory(strArg("network", "onyx"), strArg("deployer", ""))
		if err != nil {
			return err.Error(), true
		}
		height, rpcUsed, err := client.LatestHeight()
		if err != nil {
			return fmt.Sprintf("RPC unreachable: %v", err), true
		}
		stats, _, sErr := client.Stats()
		out := map[string]any{
			"network": net.Name, "chainId": net.ChainID, "rpcUsed": rpcUsed,
			"blockHeight": height, "vigilPkg": net.VigilPkg,
		}
		if sErr != nil {
			out["realmStatus"] = "pending_gpas"
			out["detail"] = sErr.Error()
		} else {
			out["realmStatus"] = "enabled"
			out["stats"] = stats
		}
		b, _ := json.MarshalIndent(out, "", "  ")
		return string(b), false

	case "vigil_list_vaults":
		client, _, err := s.clientFactory(strArg("network", "onyx"), strArg("deployer", ""))
		if err != nil {
			return err.Error(), true
		}
		offset := int(intArg("offset", 0))
		limit := int(intArg("limit", 20))
		vaults, rpcUsed, vErr := client.ListVaults(offset, limit)
		if vErr != nil {
			return fmt.Sprintf("unable to list vaults via %s: %v", rpcUsed, vErr), true
		}
		b, _ := json.MarshalIndent(map[string]any{"rpcUsed": rpcUsed, "count": len(vaults), "vaults": vaults}, "", "  ")
		return string(b), false

	case "vigil_check_health":
		client, net, err := s.clientFactory(strArg("network", "onyx"), strArg("deployer", ""))
		if err != nil {
			return err.Error(), true
		}
		height, rpcUsed, err := client.LatestHeight()
		if err != nil {
			return err.Error(), true
		}
		vaults, _, vErr := client.ListVaults(0, 100)
		if vErr != nil {
			b, _ := json.MarshalIndent(map[string]any{
				"network": net.Name, "blockHeight": height, "rpcUsed": rpcUsed,
				"realmStatus": "pending_gpas", "detail": vErr.Error(),
			}, "", "  ")
			return string(b), false
		}
		var silent, grace, exec []uint64
		for _, v := range vaults {
			switch v.Status {
			case "SILENT":
				silent = append(silent, v.ID)
			case "GRACE":
				grace = append(grace, v.ID)
			case "EXECUTABLE":
				exec = append(exec, v.ID)
			}
		}
		b, _ := json.MarshalIndent(map[string]any{
			"network": net.Name, "blockHeight": height, "rpcUsed": rpcUsed,
			"totalChecked": len(vaults), "silentVaultIds": silent,
			"graceAlertVaultIds": grace, "executableVaultIds": exec,
		}, "", "  ")
		return string(b), false

	case "vigil_simulate_payout":
		bal := intArg("balance_ugnot", 0)
		bps := intArg("keeper_bps", 100)
		gas := intArg("est_gas_ugnot", 1_000_000)
		spec := strArg("heirs_spec", "")
		heirs, err := parseSpec(spec)
		if err != nil {
			return err.Error(), true
		}
		sim, err := rpcclient.SimulatePayout(bal, bps, gas, heirs)
		if err != nil {
			return err.Error(), true
		}
		b, _ := json.MarshalIndent(sim, "", "  ")
		return string(b), false

	case "vigil_build_gnokey_cmd":
		_, net, err := s.clientFactory(strArg("network", "onyx"), strArg("deployer", ""))
		if err != nil {
			return err.Error(), true
		}
		fn := strArg("func", "")
		if fn == "" {
			return "func is required", true
		}
		var fnArgs []string
		if rawList, ok := args["args"].([]any); ok {
			for _, item := range rawList {
				fnArgs = append(fnArgs, fmt.Sprint(item))
			}
		}
		cmd := rpcclient.BuildGnokeyCommand(net, fn, fnArgs, intArg("send_ugnot", 0), strArg("key_name", "mykey"))
		return cmd, false

	default:
		return "unknown tool: " + name, true
	}
}

func parseSpec(spec string) ([]rpcclient.Heir, error) {
	if strings.TrimSpace(spec) == "" {
		return nil, fmt.Errorf("heirs_spec is required")
	}
	var out []rpcclient.Heir
	for _, part := range strings.Split(spec, ",") {
		kv := strings.SplitN(strings.TrimSpace(part), ":", 2)
		if len(kv) != 2 {
			return nil, fmt.Errorf("invalid heir entry %q (expected addr:bps)", part)
		}
		bps, err := strconv.ParseInt(strings.TrimSpace(kv[1]), 10, 64)
		if err != nil {
			return nil, fmt.Errorf("invalid bps in %q", part)
		}
		out = append(out, rpcclient.Heir{Addr: strings.TrimSpace(kv[0]), Bps: bps})
	}
	return out, nil
}

func errResp(id json.RawMessage, code int, msg string) *rpcResponse {
	return &rpcResponse{
		JSONRPC: "2.0",
		ID:      id,
		Error:   &rpcError{Code: code, Message: msg},
	}
}

func (s *mcpServer) serve(r io.Reader, w io.Writer) error {
	scanner := bufio.NewScanner(r)
	scanner.Buffer(make([]byte, 0, 64*1024), 1024*1024)
	enc := json.NewEncoder(w)

	for scanner.Scan() {
		line := strings.TrimSpace(scanner.Text())
		if line == "" {
			continue
		}
		var req rpcRequest
		if err := json.Unmarshal([]byte(line), &req); err != nil {
			_ = enc.Encode(errResp(nil, -32700, "parse error: "+err.Error()))
			continue
		}
		if resp := s.handle(req); resp != nil {
			if err := enc.Encode(resp); err != nil {
				return err
			}
		}
	}
	return scanner.Err()
}

func main() {
	if err := newServer().serve(os.Stdin, os.Stdout); err != nil {
		fmt.Fprintf(os.Stderr, "vigil-mcp error: %v\n", err)
		os.Exit(1)
	}
}
