/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ["mysql2"],
  async redirects() {
    // Old bookmarks from v2 keep working
    return [
      { source: "/", destination: "/staff", permanent: false },
      { source: "/staff/admin", destination: "/admin", permanent: false },
      { source: "/staff/service", destination: "/sales", permanent: false },
      { source: "/staff/kitchen", destination: "/kitchen", permanent: false },
      { source: "/staff/display", destination: "/monitor", permanent: false },
      { source: "/table/:id", destination: "/order?table=:id", permanent: false },
    ];
  },
};
export default nextConfig;
