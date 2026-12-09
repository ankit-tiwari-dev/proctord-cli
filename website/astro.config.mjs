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
      description: "Rules and a supervisor for AI coding agents. Every tool call is checked before it runs.",
      favicon: "/favicon.svg",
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
