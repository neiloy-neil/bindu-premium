import Image from "next/image"

export default function StoreLoading() {
  return (
    <div
      className="flex min-h-[60vh] flex-col items-center justify-center gap-6 bg-bindu-light-grey"
      role="status"
      aria-label="Loading"
    >
      <div className="bindu-inline-loader flex flex-col items-center gap-6">
        <Image src="/brand/logo.webp" alt="Bindu Premium" width={220} height={63} priority unoptimized />
        <span className="bindu-loader-bar" />
      </div>
    </div>
  )
}
