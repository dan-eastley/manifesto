// Static asset imports, declared here so `tsc` works before Next generates next-env.d.ts (e.g. in CI).
declare module "*.svg" {
  const content: import("next/dist/shared/lib/image-external").StaticImageData;
  export default content;
}
