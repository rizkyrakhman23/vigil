// PKGPATH: gno.land/r/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/vigil/v3/filetests/z_purge_shard
package z_purge_shard

import (
	"chain"
	"strings"
	"testing"
	"time"

	"gno.land/p/nt/testutils/v0"
	"gno.land/r/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/vigil/v3"
)

var (
	alice   = testutils.TestAddress("alice")
	bob     = testutils.TestAddress("bob")
	carol   = testutils.TestAddress("carol")
	dave    = testutils.TestAddress("dave")
	keeper  = testutils.TestAddress("keeper")
	vaultID uint64
)

func setUnix(ts int64) {
	ctx := testing.GetContext()
	ctx.Time = time.Unix(ts, 0)
	testing.SetContext(ctx)
}

func init(cur realm) {
	setUnix(1_900_000_000)
	vAddr := chain.PackageAddress("gno.land/r/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/vigil/v3")
	coins := chain.NewCoins(chain.NewCoin("ugnot", 10_000_000))
	testing.SetOriginCaller(alice)
	testing.SetOriginSend(coins)
	testing.IssueCoins(vAddr, coins)
	testing.SetRealm(testing.NewUserRealm(alice))

	spec := bob.String() + ":4000," + carol.String() + ":3500," + dave.String() + ":2500"
	vaultID = vigil.CreateVault(cross(cur), spec, "", 300, 300, 100, "Storage Refund Proof Vault", "")

	// Store 3 x 512-byte encrypted Shamir shards (1 per heir)
	payload := "v1:salt1234567890ab:iv1234567890abcd:" + strings.Repeat("A", 475)
	for _, h := range []address{bob, carol, dave} {
		testing.SetOriginCaller(alice)
		testing.SetOriginSend(nil)
		testing.SetRealm(testing.NewUserRealm(alice))
		vigil.SetHeirShard(cross(cur), vaultID, 2, h, payload)
	}

	// Expire and settle the vault
	setUnix(1_900_000_300)
	testing.SetOriginCaller(keeper)
	testing.SetOriginSend(nil)
	testing.SetRealm(testing.NewUserRealm(keeper))
	vigil.TriggerGrace(cross(cur), vaultID)

	setUnix(1_900_000_600)
	testing.SetOriginCaller(keeper)
	testing.SetOriginSend(nil)
	testing.SetRealm(testing.NewUserRealm(keeper))
	vigil.Execute(cross(cur), vaultID)
}

func main(cur realm) {
	// Measure ONLY Bob calling PurgeShard -> real negative GnoVM storage delta (= deposit refund!)
	testing.SetOriginCaller(bob)
	testing.SetOriginSend(nil)
	testing.SetRealm(testing.NewUserRealm(bob))
	vigil.PurgeShard(cross(cur), vaultID)
	println("PURGED_SHARD_FOR_BOB_OK")
}

// Output:
// PURGED_SHARD_FOR_BOB_OK

// Storage:
// gno.land/r/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/vigil/v3: -2592
// gno.land/r/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/vigil/v3/filetests/z_purge_shard: 0
