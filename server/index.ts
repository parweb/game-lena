import { serve } from "bun";
import { file } from "bun";
import index from "../src/index.html";
import { join } from "path";
import { generatePreview } from "./preview-generator";
import { pathAfter, serveFile } from "./static";

const server = serve({
  port: 10111,
  routes: {
    // Serve PWA manifest
    "/manifest.json": async () => {
      return new Response(
        file(join(process.cwd(), "public", "manifest.json")),
        {
          headers: {
            "Content-Type": "application/manifest+json",
            "Cache-Control": "public, max-age=86400",
          },
        },
      );
    },

    // Serve Service Worker (must be at root scope)
    "/sw.js": async () => {
      return new Response(file(join(process.cwd(), "public", "sw.js")), {
        headers: {
          "Content-Type": "application/javascript",
          "Cache-Control": "no-cache",
          "Service-Worker-Allowed": "/",
        },
      });
    },

    // Serve offline fallback page
    "/offline.html": async () => {
      return new Response(file(join(process.cwd(), "public", "offline.html")), {
        headers: {
          "Content-Type": "text/html",
        },
      });
    },

    // Generate game previews on-demand with caching
    "/api/preview/:gameId": async (req) => {
      const gameId = req.params.gameId;
      try {
        const imageBuffer = await generatePreview(gameId);
        return new Response(new Uint8Array(imageBuffer), {
          headers: {
            "Content-Type": "image/png",
            "Cache-Control": "public, max-age=31536000", // Cache for 1 year
          },
        });
      } catch (error) {
        console.error(`Error generating preview for ${gameId}:`, error);
        return new Response("Preview generation failed", { status: 500 });
      }
    },

    // Serve static game files from games directory
    "/games/*": (req) =>
      serveFile(join(process.cwd(), "games"), pathAfter(req, "/games/")),

    // Serve preview images from public directory
    "/previews/*": (req) =>
      serveFile(
        join(process.cwd(), "public", "previews"),
        pathAfter(req, "/previews/"),
      ),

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
