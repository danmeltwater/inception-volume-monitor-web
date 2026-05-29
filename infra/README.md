# inception-volume-monitor-web — Infrastructure

Internal SPA + nginx proxy in front of the
[`inception-volume-monitor`](../../inception-volume-monitor) backend.

## Layout

```
infra/
└── k8s/
    ├── inception-dev/azure/   # aks-indium-dev-ne-001
    └── inception-prod/azure/  # aks-cobalt-prod-ne-001
```

No Terraform — the frontend is stateless. It needs no Azure-managed dependencies
(no DB, no Front Door, no storage account). If we ever need a CDN edge for static
assets or a public hostname, an `infra/terraform/azure/...` directory should be
added following the backend's convention.

## Hosts

| Env  | URL                                                |
| ---- | -------------------------------------------------- |
| dev  | `ivm-dev.k8s-indium.internal.azure.meltwater.io`  |
| prod | `ivm.k8s-cobalt.internal.azure.meltwater.io`      |

## Backend wiring

nginx proxies `/api/` and `/actuator/` to the backend Service. Hosts are
injected via two env vars rendered into `/etc/nginx/templates/default.conf.template`
by the stock `nginx:alpine` entrypoint (`/docker-entrypoint.d/20-envsubst-on-templates.sh`):

| Env var            | Default in the Deployment                                                         |
| ------------------ | --------------------------------------------------------------------------------- |
| `BACKEND_HOST`     | `inception-volume-monitor.inception-{env}.svc.cluster.local:80`                   |
| `BACKEND_MGMT_HOST`| `inception-volume-monitor.inception-{env}.svc.cluster.local:8082`                 |

Local Docker overrides them via `docker run -e BACKEND_HOST=host.docker.internal:18080`.

## Deploy

```sh
kubectl --context aks-cobalt-prod-ne-001 -n inception-prod \
  apply -f infra/k8s/inception-prod/azure/
kubectl --context aks-indium-dev-ne-001 -n inception-dev \
  apply -f infra/k8s/inception-dev/azure/
```

CI: `.github/workflows/build-and-push.yaml` builds + pushes to GHCR,
`.github/workflows/deploy.yaml` runs `kubectl apply` + `kubectl set image` on
push to `main` (dev) or manual `workflow_dispatch` (prod).

## Validation

```sh
kubeconform -strict -summary infra/k8s/inception-{dev,prod}/azure/*.yaml
npm run build
docker build -t ivm-web:test . \
  && docker run --rm -e BACKEND_HOST=svc:80 -e BACKEND_MGMT_HOST=svc:8082 ivm-web:test \
       nginx -T 2>&1 | grep -E 'proxy_pass|BACKEND_HOST'
# Expect: no literal ${BACKEND_HOST} left in the rendered config.
```

## Outstanding TODOs

1. Set `ghcr-login-secret` in both namespaces (org-level GHCR PAT).
2. Cert-manager `letsencrypt` ClusterIssuer must already be installed on both clusters.
3. If we add a public Internet-facing hostname later, add a Front Door TF module here.
