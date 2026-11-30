import Image from "next/image"

export default function Loading() {
  return (
    <div className="bindu-loader" role="status" aria-label="Loading Bindu Premium">
      <Image src="/brand/logo.webp" alt="Bindu Premium" width={260} height={74} priority unoptimized />
      <span className="bindu-loader-bar" />
    </div>
  )
}
