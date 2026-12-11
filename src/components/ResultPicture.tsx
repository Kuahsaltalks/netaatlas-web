// Phase 4, P4-6: the button "Result as a picture" and the window with the finished picture (Share, Save, Close).
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { IconDownload, IconPhoto, IconShare3 } from '@tabler/icons-react';
import { PAGE_LANG } from '../lib/lang';
import type { PictureFacts } from '../lib/resultPicture';

const t =
  PAGE_LANG === 'hi'
    ? { btn: 'नतीजा तस्वीर में', head: 'WhatsApp स्टेटस के लिए', share: 'तस्वीर भेजें', save: 'तस्वीर सेव करें', close: 'बंद करें', making: 'तस्वीर बन रही है…', fail: 'तस्वीर नहीं बन पाई। दोबारा कोशिश करें।' }
    : { btn: 'Result as a picture', head: 'For WhatsApp Status', share: 'Share picture', save: 'Save picture', close: 'Close', making: 'Making the picture…', fail: 'The picture could not be made. Please try again.' };

interface Made {
  src: string;
  link: string;
  file: File;
  canShare: boolean;
}

export const ResultPicture: React.FC<{ facts: PictureFacts; file: string; text: string; alt: string }> = ({ facts, file, text, alt }) => {
  const [open, setOpen] = useState(false);
  const [made, setMade] = useState<Made | null>(null);
  const [failed, setFailed] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const close = useCallback(() => {
    setOpen(false);
    button.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    let on = true;
    let link = '';
    setFailed(false);
    setMade(null);
    import('../lib/resultPicture')
      .then((m) => m.drawResult(facts))
      .then(async (canvas) => {
        const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png'));
        if (!blob) throw new Error('no picture');
        const png = new File([blob], file, { type: 'image/png' });
        if (!on) return;
        link = URL.createObjectURL(blob);
        // The picture on screen is a data: address, because the site's security rules allow no other kind made in the browser
        setMade({ src: canvas.toDataURL('image/png'), link, file: png, canShare: Boolean(navigator.canShare?.({ files: [png] })) });
      })
      .catch(() => on && setFailed(true));
    return () => {
      on = false;
      if (link) URL.revokeObjectURL(link);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    box.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      if (e.key !== 'Tab') return;
      // the Tab key stays inside the window
      const all = [...(box.current?.querySelectorAll<HTMLElement>('a[href], button') || [])];
      const [first, last] = [all[0], all[all.length - 1]];
      if (!first) return;
      if (e.shiftKey && (document.activeElement === first || document.activeElement === box.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', key);
    return () => {
      document.body.style.overflow = before;
      document.removeEventListener('keydown', key);
    };
  }, [open, close]);

  const share = () => made && navigator.share({ files: [made.file], text }).catch(() => undefined);

  return (
    <>
      <button className="btn pic" type="button" onClick={() => setOpen(true)} ref={button}>
        <IconPhoto size={20} aria-hidden="true" />
        {t.btn}
      </button>
      {open &&
        createPortal(
          <div className="ip picw" onClick={(e) => e.target === e.currentTarget && close()}>
            <div className="picb" role="dialog" aria-modal="true" aria-label={t.btn} tabIndex={-1} ref={box}>
              <p className="pich">{t.head}</p>
              {made ? <img src={made.src} alt={alt} width={1080} height={1920} /> : <div className="picm" role="status">{failed ? t.fail : t.making}</div>}
              <div className="picn">
                {made?.canShare && (
                  <button className="btn wa" type="button" onClick={share}>
                    <IconShare3 size={20} aria-hidden="true" />
                    {t.share}
                  </button>
                )}
                {made && (
                  <a className="btn" href={made.link} download={file}>
                    <IconDownload size={20} aria-hidden="true" />
                    {t.save}
                  </a>
                )}
                <button className="btn" type="button" onClick={close}>
                  {t.close}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
