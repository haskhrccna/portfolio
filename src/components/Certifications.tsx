import { useLanguage } from '@/contexts/LanguageContext';
import { Card } from "@/components/ui/card";
import { Award, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { csppCertification, cpmaiCertification, gpmCertification, pmpCertification, otherCertifications } from '@/data/certificateData';

interface CertificationImage {
  id: string;
  title: string;
  date: string;
  storage_path: string;
  public_url: string;
  is_featured: boolean;
  display_order: number;
  is_active: boolean;
}

// Built-in list shown when the database can't be reached or has no rows,
// so the section never shows an error to visitors
const fallbackCertifications: CertificationImage[] = [
  ...[csppCertification, cpmaiCertification, gpmCertification, pmpCertification].map((c, i) => ({ c, featured: true, order: i })),
  ...otherCertifications.map((c, i) => ({ c, featured: false, order: i + 4 })),
].map(({ c, featured, order }) => ({
  id: `static-${c.id}`,
  title: c.title,
  date: c.date,
  storage_path: '',
  public_url: c.imageUrl,
  is_featured: featured,
  display_order: order,
  is_active: true,
}));

// Defined outside Certifications so it keeps its state (e.g. image error) across re-renders
const CertificationCard = ({ cert }: { cert: CertificationImage }) => {
  const [imageError, setImageError] = useState(false);
  // Featured certifications get larger width
  const isFeatured = cert.is_featured;

  return (
    <Card
      className="glass p-6 relative group cursor-pointer overflow-hidden
        hover:bg-white/10 transition-all duration-300
        hover:border-gold/30"
    >
      <div className={`flex ${isFeatured ? 'items-center' : 'items-start'} space-x-4`}>
        <div className={`${isFeatured ? 'w-32 h-32 sm:w-40 sm:h-40' : 'w-24 h-24'} flex-shrink-0 rounded-lg overflow-hidden bg-white/5
          group-hover:animate-pulse transition-all duration-300 flex items-center justify-center`}>
          {imageError ? (
            <Award className="w-12 h-12 text-gold" />
          ) : (
            <img
              src={cert.public_url}
              alt={cert.title}
              className={`w-full h-full object-contain ${isFeatured ? 'p-1' : 'p-2'} group-hover:scale-105 transition-transform duration-300`}
              onError={() => setImageError(true)}
              loading="lazy"
            />
          )}
        </div>
      <div>
        <h3 className="font-display text-lg font-bold text-ivory mb-3 tracking-tight 
          group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r 
          group-hover:from-gold group-hover:to-gold-soft transition-all duration-300">
          {cert.title}
        </h3>
        <p className="font-mono text-sm text-stone group-hover:text-ivory transition-colors duration-300">
          {cert.date}
        </p>
      </div>
    </div>
    {/* Sparkle effect overlay */}
    <div className="absolute inset-0 -z-10 bg-gradient-to-r from-transparent via-white/10 to-transparent
      translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000
      group-hover:animate-spark-repeat"></div>
    </Card>
  );
};

export const Certifications = () => {
  const { t } = useLanguage();

  // Fetch certifications from database
  const { data, isLoading, error } = useQuery({
    queryKey: ['certifications'],
    retry: 1,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('certification_images')
        .select('*')
        .eq('is_active', true)
        .order('display_order', { ascending: true });

      if (error) throw error;
      return data as CertificationImage[];
    }
  });

  // Show loading state
  if (isLoading) {
    return (
      <section id="certifications" className="section-padding relative z-10">
        <div className="max-w-4xl mx-auto">
          <h2 className="display-title text-center mb-16">
            {t('certifications.title')}
          </h2>
          <div className="flex justify-center items-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-gold" />
          </div>
        </div>
      </section>
    );
  }

  if (error) {
    console.error('Certifications could not be loaded, showing the built-in list:', error);
  }

  const certifications = !error && data && data.length > 0 ? data : fallbackCertifications;

  // Separate featured and regular certifications
  const featuredCerts = certifications?.filter(cert => cert.is_featured) || [];
  const regularCerts = certifications?.filter(cert => !cert.is_featured) || [];

  return (
    <section id="certifications" className="section-padding relative z-10">
      <div className="max-w-4xl mx-auto">
        <h2 className="display-title text-center mb-16">
          {t('certifications.title')}
        </h2>

        {/* Featured Certifications */}
        {featuredCerts.length > 0 && (
          <div className="space-y-6 mb-12">
            {featuredCerts.map((cert, index) => (
              <div
                key={cert.id}
                className="animate-fade-up"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <CertificationCard cert={cert} />
              </div>
            ))}
          </div>
        )}

        {/* Other Certifications */}
        {regularCerts.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {regularCerts.map((cert, index) => (
              <div
                key={cert.id}
                className="animate-fade-up"
                style={{ animationDelay: `${(index + featuredCerts.length) * 0.1}s` }}
              >
                <CertificationCard cert={cert} />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};