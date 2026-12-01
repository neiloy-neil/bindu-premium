import SizeGuideTables from "@/components/store/SizeGuideTables"

export const metadata = {
  title: "Size Guide | Bindu Premium",
  description: "Comprehensive size guide and measurements for Bindu Premium garments.",
}

export default function SizeGuidePage() {
  return (
    <div className="bg-bindu-light-grey min-h-screen pb-32">
      {/* Header */}
      <section className="pt-32 pb-16 px-4 text-center max-w-3xl mx-auto">
        <h1 className="text-4xl md:text-6xl font-heading font-bold text-bindu-navy uppercase tracking-tight mb-6">
          Size Guide
        </h1>
        <p className="text-bindu-text-muted text-lg">
          Find your perfect fit. Switch between inches and centimetres below.
        </p>
      </section>

      {/* Main Content */}
      <section className="max-w-4xl mx-auto px-4 space-y-16">
        
        <SizeGuideTables />

        {/* How to Measure */}
        <div className="bg-bindu-navy text-white p-8 md:p-12">
          <h2 className="text-2xl font-heading font-bold uppercase tracking-tight mb-8 text-bindu-orange">
            How To Measure
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-widest mb-3 border-b border-white/20 pb-3">Chest</h3>
              <p className="text-white/80 text-sm leading-relaxed">
                Measure around the fullest part of your chest, keeping the measuring tape horizontal and ensuring it is not too tight.
              </p>
            </div>
            
            <div>
              <h3 className="text-sm font-bold uppercase tracking-widest mb-3 border-b border-white/20 pb-3">Waist</h3>
              <p className="text-white/80 text-sm leading-relaxed">
                Measure around your natural waistline, where your trousers normally sit. Keep one finger between the tape and your body for a comfortable fit.
              </p>
            </div>

            <div>
              <h3 className="text-sm font-bold uppercase tracking-widest mb-3 border-b border-white/20 pb-3">Shoulder</h3>
              <p className="text-white/80 text-sm leading-relaxed">
                Measure from the tip of one shoulder across the back to the tip of the other shoulder.
              </p>
            </div>

            <div>
              <h3 className="text-sm font-bold uppercase tracking-widest mb-3 border-b border-white/20 pb-3">Inseam</h3>
              <p className="text-white/80 text-sm leading-relaxed">
                Measure from the top of your inner thigh down to the bottom of your ankle. Alternatively, measure a pair of trousers that fit you well.
              </p>
            </div>
          </div>
        </div>

      </section>
    </div>
  )
}
