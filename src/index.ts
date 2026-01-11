import { serve } from "bun";
import { file } from "bun";
import index from "./index.html";
import { join } from "path";

const server = serve({
  port: 10111,
  routes: {
    // Serve static game files from games directory
    "/games/*": async (req) => {
      const url = new URL(req.url);
      const filePath = join(process.cwd(), url.pathname);
      try {
        return new Response(file(filePath));
      } catch (e) {
        return new Response("Game not found", { status: 404 });
      }
    },

    // Serve preview images from public directory
    "/previews/*": async (req) => {
      const url = new URL(req.url);
      const filePath = join(process.cwd(), 'public', url.pathname);
      try {
        return new Response(file(filePath));
      } catch (e) {
        return new Response("Preview not found", { status: 404 });
      }
    },

    // Serve index.html for all unmatched routes.
    "/*": index,

    "/api/hello": {
      async GET(req) {
        return Response.json({
          message: "Hello, world!",
          method: "GET",
        });
      },
      async PUT(req) {
        return Response.json({
          message: "Hello, world!",
          method: "PUT",
        });
      },
    },

    "/api/hello/:name": async (req) => {
      const name = req.params.name;
      return Response.json({
        message: `Hello, ${name}!`,
      });
    },
  },

  development: process.env.NODE_ENV !== "production" && {
    // Enable browser hot reloading in development
    hmr: true,

    // Echo console logs from the browser to the server
    console: true,
  },
});

console.log(`🚀 Server running at ${server.url}`);
