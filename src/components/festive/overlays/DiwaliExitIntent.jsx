import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowRight, Gift, Snowflake, X } from 'lucide-react';
import { Modal } from '../../ui/Modal';
import { useFestiveMode } from '../../../hooks/useFestiveMode';
import { useExitIntent } from '../../../hooks/useExitIntent';
import { usePopupStore } from '../../../store/popupStore';

export const DiwaliExitIntent = () => {
  const location = useLocation();
  const { isActive, canShowAnimations } = useFestiveMode();
  const [isOpen, setIsOpen] = useState(false);
  const activePopup = usePopupStore((s) => s.activePopup);
  const openPopup = usePopupStore((s) => s.openPopup);
  const closePopup = usePopupStore((s) => s.closePopup);

  const isCheckoutOrCart = ['/checkout', '/cart'].includes(location.pathname);

  useExitIntent(() => {
    if (!isActive || isCheckoutOrCart) return;

    // Check if exit popup was already shown this session
    const shown = sessionStorage.getItem('zewar.diwali.exit.shown');
    if (shown || usePopupStore.getState().activePopup) return;

    setIsOpen(true);
    openPopup('diwaliExit');
    sessionStorage.setItem('zewar.diwali.exit.shown', 'true');
  }, isActive && !isCheckoutOrCart);

  const handleClose = () => {
    setIsOpen(false);
    if (activePopup === 'diwaliExit') {
      closePopup();
    }
  };

  if (!isOpen && activePopup !== 'diwaliExit') return null;

  return (
    <Modal
      open={isOpen}
      onClose={handleClose}
      size="sm"
      variant="modal"
      showClose={true}
      className="p-0 overflow-hidden bg-ivory border border-sand-border shadow-2xl rounded-[4px] max-w-md mx-auto text-center"
    >
      <div className="h-1.5 bg-gradient-to-r from-[#1B4332] via-[#9E1B32] to-[#C6A15B]" />

      <div className="p-6 sm:p-8 space-y-4">
        <div className="w-12 h-12 mx-auto rounded-full bg-[#1B4332] border border-champagne/60 flex items-center justify-center">
          <Gift className="w-6 h-6 text-[#F6E3B4]" />
        </div>

        <div className="space-y-1.5">
          <span className="eyebrow text-[#9E1B32] text-[10px] tracking-widest block">
            Before You Leave Our Boutique
          </span>
          <h3 className="font-serif text-2xl font-medium text-espresso tracking-tight">
            A Christmas Gift For You
          </h3>
          <p className="font-sans text-xs sm:text-sm text-espresso/75 leading-relaxed max-w-xs mx-auto">
            Take home complimentary luxury holiday gift packaging and insured Pan-India shipping on all orders today.
          </p>
        </div>

        {/* Promotion pill */}
        <div className="p-3 bg-white border border-[#1B4332]/30 rounded-[3px] text-xs text-espresso space-y-1">
          <p className="font-semibold text-[#1B4332] flex items-center justify-center gap-1.5">
            <Snowflake className="w-3.5 h-3.5 text-[#9E1B32]" />
            <span>Use Code: ZEWAR10 for 10% Off</span>
          </p>
          <p className="text-[11px] text-espresso/60">
            Valid on all handcrafted earrings, necklaces, and hair ornaments.
          </p>
        </div>

        <div className="pt-2 space-y-2">
          <button
            type="button"
            onClick={handleClose}
            className="w-full py-2.5 bg-espresso hover:bg-espresso-light text-ivory text-xs uppercase tracking-widest font-semibold rounded-[2px] transition-all"
          >
            Claim & Keep Browsing
          </button>
          <button
            type="button"
            onClick={handleClose}
            className="text-[11px] text-espresso/50 hover:text-espresso"
          >
            No thank you, dismiss
          </button>
        </div>
      </div>
    </Modal>
  );
};
