/** @type {import('next').NextConfig} */
const nextConfig = {
  // Lets a production build run next to `npm run dev` (NEXT_DIST_DIR=.next-build npm run build).
  distDir: process.env.NEXT_DIST_DIR || ".next",
};
export default nextConfig;
