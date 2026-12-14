import { Hero } from "@/components/sections/home/Hero";
import { Problems } from "@/components/sections/home/Problems";
import { flags } from "@/lib/server-env";

export default function Page() {
  return (
    <>
      <Hero enable3d={flags().advanced3d} />
      <Problems />
    </>
  );
}
