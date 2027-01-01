// @ts-check
import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";

const repo = "https://github.com/ankit-tiwari-dev/proctord-cli";

export default defineConfig({
  site: "https://ankit-tiwari-dev.github.io",
  base: "/proctord-cli",
  integrations: [
    starlight({
      title: "Proctord",
      description:
        "Guardrails for AI coding agents. Proctord checks every Claude Code, Codex and OpenCode tool call before it runs.",
      favicon: "/favicon.svg",
      head: [
        {
          tag: "meta",
          attrs: { name: "google-site-verification", content: "65ixpdatE_TSvqlVLYu-IdqmROltFHuHYNM8LXRb50k" },
        },
      ],
      customCss: ["./src/styles/theme.css"],
      social: [{ icon: "github", label: "GitHub", href: repo }],
      editLink: { baseUrl: `${repo}/edit/main/website/` },
      lastUpdated: true,
      sidebar: [
        { label: "Start here", items: ["start/install", "start/quickstart"] },
        { label: "Concepts", items: ["concepts/how-it-works", "concepts/limits"] },
        {
          label: "Guides",
          items: [
            "guides/block-env-files",
            "guides/block-force-push",
            "guides/rules",
            "guides/design-rules",
            "guides/supervisor",
            "guides/context",
            "guides/ci",
            "guides/dashboard",
          ],
        },
        { label: "Reference", items: ["reference/commands", "reference/rules", "reference/configuration"] },
        { label: "FAQ", link: "/faq/" },
      ],
    }),
  ],
});
