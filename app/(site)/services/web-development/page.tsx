import { ServicePage, serviceMetadata } from "@/components/sections/service/ServicePage";

export const metadata = serviceMetadata("web-development");

export default function Page() {
  return <ServicePage slug="web-development" />;
}
