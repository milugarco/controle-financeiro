import Image from "next/image";
import Link from "next/link";

export function BrandLogo({ href = "/" }: { href?: string }) {
  return <Link className="brand-logo" href={href} aria-label="Finanças a Dois — página inicial">
    <span className="brand-logo-frame">
      <Image src="/logo.png" alt="" fill priority sizes="(max-width: 700px) 145px, 190px" />
    </span>
  </Link>;
}
