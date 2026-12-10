STAGE 0 STOP: keys file not reachable from the container

Paths searched:
- `/` (full container search excluding `/proc`, `/sys`, `/dev` for `"Antigravity Hard Memory"`, `Cloudflare.txt`, `*r2-keys*`, and `*r2*.*`)
- `/home` (`/home/bridge`, `/home/bridge/.cache`, `/home/bridge/.local`, `/home/bridge/.local/share`, `/home/node`)
- `/mnt`
- `/media`
- `/root`
- `/opt`
- `/srv`
- `/tmp`
- `/job`
- `/var`
- `/work`

Container mounts observed (`mount`): only `/job`, `/work`, and `/home/bridge` (plus `/etc/resolv.conf`, `/etc/hostname`, `/etc/hosts`) are mounted from `/dev/sda2`; no Google Drive or `"Antigravity Hard Memory"` directory is mounted or reachable.
