import { fileURLToPath, URL } from "node:url";
import { defineConfig, type Plugin } from "vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const base = "/vassalia-easy/";

function rebaseAbsoluteUrls(): Plugin {
  return {
    name: "pages-rebase-absolute-urls",
    enforce: "pre",
    transform(code, id) {
      if (!id.replaceAll("\\", "/").endsWith("/src/styles.css")) return;
      return code.replaceAll('url("/fonts/', 'url("/vassalia-easy/public/fonts/');
    },
  };
}

export default defineConfig({
  root: fileURLToPath(new URL("./pages-site", import.meta.url)),
  base,
  define: {
    "import.meta.env.VITE_ASSET_ROOT": JSON.stringify("/vassalia-easy/public/"),
  },
  publicDir: fileURLToPath(new URL("./public", import.meta.url)),
  build: {
    outDir: fileURLToPath(new URL("./dist-pages", import.meta.url)),
    emptyOutDir: true,
  },
  resolve: {
    tsconfigPaths: true,
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  server: { fs: { allow: [fileURLToPath(new URL(".", import.meta.url))] } },
  plugins: [rebaseAbsoluteUrls(), tailwindcss(), viteReact()],
});
