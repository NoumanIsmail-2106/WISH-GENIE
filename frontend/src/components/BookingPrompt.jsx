import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { FaArrowRight, FaCalendarCheck, FaTimes } from "react-icons/fa";
export default function BookingPrompt() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [source, setSource] = useState("your plan");
  const [continueAction, setContinueAction] = useState(null);
  useEffect(() => {
    const show = event => {
      setSource(event.detail?.source || "your plan");
      setContinueAction(() => event.detail?.onContinue || null);
      setOpen(true);
    };
    window.addEventListener("wishgenie:booking-prompt", show);
    return () => window.removeEventListener("wishgenie:booking-prompt", show);
  }, []);
  return <AnimatePresence>{open && <motion.div initial={{
      opacity: 0
    }} animate={{
      opacity: 1
    }} exit={{
      opacity: 0
    }} className="fixed inset-0 z-[500] grid place-items-center bg-[#291426]/45 p-4 backdrop-blur-sm"><motion.section initial={{
        opacity: 0,
        y: 16,
        scale: .96
      }} animate={{
        opacity: 1,
        y: 0,
        scale: 1
      }} exit={{
        opacity: 0,
        y: 16,
        scale: .96
      }} className="relative w-full max-w-md rounded-t-[2.5rem] rounded-br-[2.5rem] border-2 border-gold bg-[#fffaf8] p-7 text-center shadow-2xl"><button type="button" aria-label="Close" onClick={() => setOpen(false)} className="absolute right-4 top-4 grid h-8 w-8 place-items-center rounded-full text-maroon transition hover:bg-maroon/10"><FaTimes /></button><span className="mx-auto grid h-14 w-14 place-items-center rounded-full border border-gold bg-gold/10 text-2xl text-maroon"><FaCalendarCheck /></span><h2 className="mt-4 font-berkshire text-2xl text-text-dark">Ready to book?</h2><p className="mt-2 text-sm leading-6 text-text-soft">Your {source} is saved. Would you like to continue planning or go to the Booking page now?</p><div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center"><button type="button" onClick={() => {
            setOpen(false);
            continueAction?.();
          }} className="min-h-[44px] rounded-full border-2 border-maroon px-5 text-sm font-semibold text-maroon transition hover:border-gold hover:bg-[#fff2e6]">Continue Planning</button><button type="button" onClick={() => {
            setOpen(false);
            navigate("/booking");
          }} className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border-2 border-gold bg-maroon px-5 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:shadow-[0_8px_18px_rgba(139,42,92,.24)]">Go to Booking <FaArrowRight /></button></div></motion.section></motion.div>}</AnimatePresence>;
}
