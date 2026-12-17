import { useState, useEffect } from "react";
import { trackVisitor, getVisitorCount } from "@/utils/visitorTracking";

const Footer = () => {
  const [visitorCount, setVisitorCount] = useState<number>(0);

  useEffect(() => {
    const initializeVisitor = async () => {
      await trackVisitor();
      setVisitorCount(await getVisitorCount());
    };

    initializeVisitor();
  }, []);

  return (
    <footer className="relative z-10 mt-auto w-full border-t border-gold/10 py-8">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 items-center gap-4 text-center sm:grid-cols-3 sm:text-left">
          <div className="font-mono text-xs uppercase tracking-[0.16em] text-stone">
            © {new Date().getFullYear()} Hassan Adam
          </div>
          <div className="flex flex-col items-center text-sm text-stone">
            <div>
              Site Visitors: <span className="font-medium text-ivory">{visitorCount}</span>
            </div>
            <div className="mt-1 font-mono text-xs">
              Last updated: {new Date(__BUILD_DATE__).toLocaleDateString()}
            </div>
          </div>
          <div className="text-sm text-stone sm:text-right">All Rights Reserved</div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
