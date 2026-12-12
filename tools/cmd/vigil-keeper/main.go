package main

import (
	"encoding/json"
	"flag"
	"fmt"
	"os"
	"os/exec"
	"strconv"
	"strings"
	"time"

	"github.com/rizkyrakhman23/vigil/tools/pkg/rpcclient"
)

func main() {
	if len(os.Args) < 2 {
		printUsage()
		os.Exit(1)
	}

	sub := os.Args[1]
	args := os.Args[2:]

	switch sub {
	case "status":
		runStatus(args)
	case "watch":
		runWatch(args)
	case "simulate":
		runSimulate(args)
	case "help", "-h", "--help":
		printUsage()
	default:
		fmt.Fprintf(os.Stderr, "unknown subcommand %q\n\n", sub)
		printUsage()
		os.Exit(1)
	}
}

func printUsage() {
	fmt.Println(`vigil-keeper — Autonomous Keeper Bot & Owner Anti-Theft Alert Daemon for Vigil (Gno.land)

Usage:
  vigil-keeper status   [-network onyx|mainnet] [-deployer g1...] [-json]
  vigil-keeper watch    [-network onyx|mainnet] [-deployer g1...] [-interval 30s] [-once]
                        [-dry-run] [-key vigil-keeper] [-gnokey gnokey]
                        [-min-profit-ugnot 1000000] [-est-gas-ugnot 1000000]
                        [-webhook https://...] [-telegram-token ...] [-telegram-chat ...]
  vigil-keeper simulate [-balance 50000000] [-keeper-bps 100] [-est-gas 1000000]
                        [-heirs "g1bob:6000,g1carol:4000"]`)
}

func runStatus(args []string) {
	fs := flag.NewFlagSet("status", flag.ExitOnError)
	network := fs.String("network", "onyx", "target network: onyx or mainnet")
	deployer := fs.String("deployer", rpcclient.DefaultDeployer, "deployer g1 address")
	asJSON := fs.Bool("json", false, "output machine-readable JSON")
	_ = fs.Parse(args)

	net, err := rpcclient.GetNetwork(*network, *deployer)
	if err != nil {
		fatalf("%v", err)
	}
	client := rpcclient.New(net)

	height, rpcUsed, err := client.LatestHeight()
	if err != nil {
		fatalf("RPC status failed: %v", err)
	}

	stats, _, statsErr := client.Stats()
	vaults, _, vaultsErr := client.ListVaults(0, 50)

	if *asJSON {
		out := map[string]any{
			"network":     net.Name,
			"chainId":     net.ChainID,
			"rpcUsed":     rpcUsed,
			"blockHeight": height,
			"vigilPkg":    net.VigilPkg,
		}
		if statsErr != nil {
			out["realmStatus"] = "pending_gpas"
			out["realmError"] = statsErr.Error()
		} else {
			out["realmStatus"] = "enabled"
			out["stats"] = stats
			out["vaults"] = vaults
		}
		enc := json.NewEncoder(os.Stdout)
		enc.SetIndent("", "  ")
		_ = enc.Encode(out)
		return
	}

	fmt.Printf("Vigil Keeper Status [%s / %s]\n", net.Name, net.ChainID)
	fmt.Printf("  RPC Endpoint : %s (block #%s)\n", rpcUsed, height)
	fmt.Printf("  Realm Path   : %s\n", net.VigilPkg)
	if statsErr != nil {
		fmt.Printf("  Realm State  : PENDING GPAS (%v)\n", statsErr)
		return
	}
	fmt.Printf("  Vaults       : %d created | %d settled | %d closed\n",
		stats.TotalVaultsCreated, stats.TotalVaultsSettled, stats.TotalVaultsClosed)
	fmt.Printf("  TVL          : %.6f GNOT (%d ugnot)\n", float64(stats.TotalValueLockedUgnot)/1e6, stats.TotalValueLockedUgnot)
	fmt.Printf("  Distributed  : %.6f GNOT | Keeper Paid: %.6f GNOT\n",
		float64(stats.TotalDistributedUgnot)/1e6, float64(stats.TotalKeeperPaidUgnot)/1e6)
	fmt.Printf("  Check-Ins    : %d | Owner Vetoes: %d\n", stats.TotalCheckIns, stats.TotalVetoes)

	if vaultsErr == nil && len(vaults) > 0 {
		fmt.Println("\nActive / Tracked Vaults:")
		for _, v := range vaults {
			fmt.Printf("  #%d [%-10s] %-26s bal=%d ugnot keeper=%dbps rem=%ds\n",
				v.ID, v.Status, truncate(v.Title, 26), v.BalanceUgnot, v.KeeperBps, v.RemainingSec)
		}
	}
}

func runWatch(args []string) {
	fs := flag.NewFlagSet("watch", flag.ExitOnError)
	network := fs.String("network", "onyx", "target network: onyx or mainnet")
	deployer := fs.String("deployer", rpcclient.DefaultDeployer, "deployer g1 address")
	interval := fs.Duration("interval", 30*time.Second, "poll interval")
	once := fs.Bool("once", false, "run a single scan pass and exit")
	dryRun := fs.Bool("dry-run", true, "simulate actions without broadcasting transactions")
	keyName := fs.String("key", "vigil-keeper", "gnokey key name used when -dry-run=false")
	gnokeyBin := fs.String("gnokey", "gnokey", "path to gnokey v1.8.1 binary")
	estGas := fs.Int64("est-gas-ugnot", 1_000_000, "estimated gas fee in ugnot for profitability check")
	minProfit := fs.Int64("min-profit-ugnot", 0, "minimum net profit in ugnot required to Execute")
	webhook := fs.String("webhook", "", "Discord/Slack/generic webhook URL for owner anti-theft alerts")
	tgToken := fs.String("telegram-token", "", "Telegram Bot token for owner anti-theft alerts")
	tgChat := fs.String("telegram-chat", "", "Telegram chat ID for owner anti-theft alerts")
	_ = fs.Parse(args)

	net, err := rpcclient.GetNetwork(*network, *deployer)
	if err != nil {
		fatalf("%v", err)
	}
	client := rpcclient.New(net)
	alertedGrace := map[uint64]bool{}

	fmt.Printf("[vigil-keeper] starting watch on %s (%s) pkg=%s dryRun=%v interval=%s\n",
		net.Name, net.ChainID, net.VigilPkg, *dryRun, interval.String())

	for {
		scanOnce(client, net, *dryRun, *gnokeyBin, *keyName, *estGas, *minProfit, *webhook, *tgToken, *tgChat, alertedGrace)
		if *once {
			return
		}
		time.Sleep(*interval)
	}
}

func scanOnce(
	client *rpcclient.Client,
	net rpcclient.Network,
	dryRun bool,
	gnokeyBin, keyName string,
	estGas, minProfit int64,
	webhook, tgToken, tgChat string,
	alertedGrace map[uint64]bool,
) {
	now := time.Now().UTC().Format(time.RFC3339)
	height, rpcUsed, err := client.LatestHeight()
	if err != nil {
		fmt.Printf("[%s] WARN: RPC unreachable: %v\n", now, err)
		return
	}

	vaults, _, err := client.ListVaults(0, 100)
	if err != nil {
		fmt.Printf("[%s] INFO: block #%s (%s) — realm awaiting GPAS enablement (%v)\n", now, height, rpcUsed, err)
		return
	}

	var silentCount, graceCount, execCount int
	for _, v := range vaults {
		switch v.Status {
		case "SILENT":
			silentCount++
			fmt.Printf("[%s] ACTION: Vault #%d (%s) is SILENT -> TriggerGrace\n", now, v.ID, v.Title)
			broadcastOrPrint(net, rpcUsed, gnokeyBin, keyName, "TriggerGrace", []string{strconv.FormatUint(v.ID, 10)}, dryRun)

		case "GRACE":
			graceCount++
			if !alertedGrace[v.ID] {
				alertedGrace[v.ID] = true
				msg := fmt.Sprintf("VIGIL ANTI-THEFT ALERT: Vault #%d (%s, owner=%s) entered GRACE! Remaining %ds to call CheckIn or CheckInAll to veto.",
					v.ID, v.Title, v.Owner, v.RemainingSec)
				fmt.Printf("[%s] ALERT: %s\n", now, msg)
				if webhook != "" || (tgToken != "" && tgChat != "") {
					if aErr := rpcclient.SendWebhookAlert(client.HTTP, webhook, tgToken, tgChat, msg); aErr != nil {
						fmt.Printf("[%s] WARN: alert dispatch failed: %v\n", now, aErr)
					}
				}
			}

		case "EXECUTABLE":
			execCount++
			sim, simErr := rpcclient.SimulatePayout(v.BalanceUgnot, v.KeeperBps, estGas, v.Heirs)
			if simErr != nil {
				fmt.Printf("[%s] WARN: Vault #%d payout simulation failed: %v\n", now, v.ID, simErr)
				continue
			}
			netProfit := sim.KeeperBountyUgnot - estGas
			if netProfit < minProfit {
				fmt.Printf("[%s] SKIP: Vault #%d EXECUTABLE but bounty=%d ugnot < estGas+minProfit=%d ugnot\n",
					now, v.ID, sim.KeeperBountyUgnot, estGas+minProfit)
				continue
			}
			fmt.Printf("[%s] ACTION: Vault #%d (%s) is EXECUTABLE (bounty=%d ugnot, net=%+d ugnot) -> Execute\n",
				now, v.ID, v.Title, sim.KeeperBountyUgnot, netProfit)
			broadcastOrPrint(net, rpcUsed, gnokeyBin, keyName, "Execute", []string{strconv.FormatUint(v.ID, 10)}, dryRun)
		}
	}

	fmt.Printf("[%s] SCAN OK: block #%s vaults=%d (silent=%d grace=%d executable=%d)\n",
		now, height, len(vaults), silentCount, graceCount, execCount)
}

func broadcastOrPrint(net rpcclient.Network, rpcUsed, gnokeyBin, keyName, fn string, fnArgs []string, dryRun bool) {
	if dryRun {
		fmt.Println("  [dry-run] would broadcast:")
		for _, line := range strings.Split(rpcclient.BuildGnokeyCommand(net, fn, fnArgs, 0, keyName), "\n") {
			fmt.Println("   ", line)
		}
		return
	}

	cmdArgs := []string{
		"maketx", "call",
		"-pkgpath", net.VigilPkg,
		"-func", fn,
	}
	for _, a := range fnArgs {
		cmdArgs = append(cmdArgs, "-args", a)
	}
	cmdArgs = append(cmdArgs,
		"-gas-fee", "1000000ugnot",
		"-gas-wanted", "20000000",
		"-max-deposit", "1000000ugnot",
		"-broadcast",
		"-chainid", net.ChainID,
		"-remote", rpcUsed+":443",
		keyName,
	)

	cmd := exec.Command(gnokeyBin, cmdArgs...)
	cmd.Stdin = strings.NewReader("\n")
	out, err := cmd.CombinedOutput()
	if err != nil {
		fmt.Printf("  [tx error] %v\n  %s\n", err, strings.TrimSpace(string(out)))
		return
	}
	fmt.Printf("  [tx ok] %s\n", strings.TrimSpace(string(out)))
}

func runSimulate(args []string) {
	fs := flag.NewFlagSet("simulate", flag.ExitOnError)
	balance := fs.Int64("balance", 50_000_000, "vault balance in ugnot (1 GNOT = 1,000,000 ugnot)")
	keeperBps := fs.Int64("keeper-bps", 100, "keeper bounty in basis points (0..500)")
	estGas := fs.Int64("est-gas", 1_000_000, "estimated gas fee in ugnot")
	heirsSpec := fs.String("heirs", "g1bob:6000,g1carol:3000,g1dave:1000", "comma-separated addr:bps summing to 10000")
	asJSON := fs.Bool("json", false, "output JSON")
	_ = fs.Parse(args)

	heirs, err := parseHeirsFlag(*heirsSpec)
	if err != nil {
		fatalf("invalid -heirs: %v", err)
	}
	sim, err := rpcclient.SimulatePayout(*balance, *keeperBps, *estGas, heirs)
	if err != nil {
		fatalf("simulation error: %v", err)
	}

	if *asJSON {
		enc := json.NewEncoder(os.Stdout)
		enc.SetIndent("", "  ")
		_ = enc.Encode(sim)
		return
	}

	fmt.Printf("Vigil Zero-Dust Settlement Simulation\n")
	fmt.Printf("  Vault Balance   : %d ugnot (%.6f GNOT)\n", sim.BalanceUgnot, float64(sim.BalanceUgnot)/1e6)
	fmt.Printf("  Keeper Bounty   : %d ugnot (%d bps = %.2f%%)\n", sim.KeeperBountyUgnot, sim.KeeperBps, float64(sim.KeeperBps)/100)
	fmt.Printf("  Est. Gas Fee    : %d ugnot | Profitable: %v (net %+d ugnot)\n",
		sim.EstimatedGasUgnot, sim.ProfitableToKeeper, sim.KeeperBountyUgnot-sim.EstimatedGasUgnot)
	fmt.Println("  Heir Payouts    :")
	var checkSum int64 = sim.KeeperBountyUgnot
	for _, h := range sim.HeirPayouts {
		checkSum += h.AmountUgnot
		fmt.Printf("    - %-18s (%4d bps) -> %d ugnot (%.6f GNOT)\n",
			h.Addr, h.Bps, h.AmountUgnot, float64(h.AmountUgnot)/1e6)
	}
	fmt.Printf("  Invariant Check : sum=%d == balance=%d (dust=%d ugnot)\n",
		checkSum, sim.BalanceUgnot, sim.BalanceUgnot-checkSum)
}

func parseHeirsFlag(spec string) ([]rpcclient.Heir, error) {
	parts := strings.Split(strings.TrimSpace(spec), ",")
	var heirs []rpcclient.Heir
	for _, p := range parts {
		p = strings.TrimSpace(p)
		if p == "" {
			continue
		}
		kv := strings.SplitN(p, ":", 2)
		if len(kv) != 2 {
			return nil, fmt.Errorf("expected addr:bps, got %q", p)
		}
		bps, err := strconv.ParseInt(strings.TrimSpace(kv[1]), 10, 64)
		if err != nil {
			return nil, fmt.Errorf("invalid bps in %q: %w", p, err)
		}
		heirs = append(heirs, rpcclient.Heir{Addr: strings.TrimSpace(kv[0]), Bps: bps})
	}
	return heirs, nil
}

func truncate(s string, max int) string {
	if len(s) <= max {
		return s
	}
	return s[:max-1] + "…"
}

func fatalf(format string, args ...any) {
	fmt.Fprintf(os.Stderr, "error: "+format+"\n", args...)
	os.Exit(1)
}
