# The development environment for this repo: the Node and Go versions CI uses, plus git and make.
# For working on the CLI only. The CLI itself runs on the host, where the agent's hooks call it before
# every tool call (docs/DECISIONS.md, D-11).
FROM node:24-bookworm@sha256:2eff7bfe375e165896a9398f15ec98647a1882909c9fb31fca16dd3e1dfe3624

# Go runs actionlint, gitleaks and osv-scanner (`go run ...` in .github/workflows), at the version CI uses.
COPY --from=golang:1.27-bookworm@sha256:4fa7c968ba93f1635670522dbb01a2c78150443e1385746924566079f36570ea /usr/local/go /usr/local/go
ENV PATH=/usr/local/go/bin:/home/node/go/bin:$PATH \
    NEXT_TELEMETRY_DISABLED=1

# The Go module cache is a volume (devcontainer.json); create it as the node user so it is writable.
RUN mkdir -p /home/node/go/pkg/mod && chown -R node:node /home/node/go

USER node
