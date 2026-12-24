# Deploy

`sn0-y.moe` runs on the owner's Dokploy server. Dokploy builds the root `Dockerfile` on each push
to `main`: Bun builds `apps/web` to static files, and nginx serves them on port 80
(`deploy/nginx.conf`). Dokploy's Traefik puts HTTPS in front and gets the certificate from
Let's Encrypt. The site has no secrets and no environment variables.

The owner does every step below. Agents never hold the server, DNS or Dokploy credentials.

## Check the image locally

```bash
docker build -t sn0-y-moe .
docker run --rm -p 127.0.0.1:8080:80 sn0-y-moe
```

Open <http://127.0.0.1:8080/>.

`deploy/smoke-test` does this on its own: it builds the image, starts it on a free port, and checks
that the home page loads and that a project page without its last `/` redirects to the relative
address. It runs in the full gate, so `verify (full)` fails on a PR that breaks the image. Running
the full gate on your own machine needs Docker.

## First setup

1. **DNS.** At the registrar, add an `A` record for `sn0-y.moe` pointing to the Dokploy server's
   public address, and an `AAAA` record if the server has IPv6. Wait until `dig +short sn0-y.moe`
   returns that address. Let's Encrypt can't issue a certificate before then.
2. **Application.** In Dokploy, create a project, then an Application in it.
3. **Source.** Choose the GitHub provider, repository `sn0-y/snowy-project-portfolio`, branch
   `main`. Install Dokploy's GitHub App first if it isn't installed.
4. **Build.** Set the build type to `Dockerfile`, with the file `Dockerfile` and the context `.`.
5. **Domain.** Under Domains, add host `sn0-y.moe`, path `/`, container port `80`. Turn on HTTPS
   and choose the Let's Encrypt certificate provider. If Dokploy asks for a Let's Encrypt email in
   its server settings, set one first.
6. **Autodeploy.** In the Application's General tab, check that Autodeploy is on.
7. **Deploy.** Press Deploy and watch the build log until the container is running.
8. **Check.** Open <https://sn0-y.moe>. The page loads, the browser shows a valid certificate,
   and `curl -I http://sn0-y.moe` redirects to `https://`.

## Redeploy after a merge

With **Autodeploy** turned on in the Application's General tab, every merge to `main` builds and
deploys on its own. Watch it under Deployments.

To redeploy by hand, open the Application in Dokploy and press **Deploy**. To roll back, merge a
revert PR to `main`. Dokploy's own Rollbacks need a registry, which this setup doesn't use.

## When it fails

- **Build fails.** Read the Dokploy build log. Run `docker build .` locally on the same commit.
- **Certificate missing.** Check that DNS points to the server and that ports 80 and 443 are open.
  Traefik retries on its own once the domain resolves.
- **404 or "Bad Gateway".** Check that the domain's container port is `80`.
