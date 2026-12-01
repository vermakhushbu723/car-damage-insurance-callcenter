import { useRef } from 'react';
import { LeftOutlined, RightOutlined } from '@ant-design/icons';

import { fileUrl } from '../../api/client.js';
import cn from '../../utils/cn.js';

/**
 * Figma: one row of the claim's vehicle photos (Documents DMS) right under the
 * analysis viewer; scrolls sideways, arrows when there are more. Red dot = damage found.
 */
export default function SurveyThumbnails({ images = [], activeKey, onSelect }) {
    const strip = useRef(null);
    if (!images.length) return null;
    const scroll = (dir) => strip.current?.scrollBy({ left: dir * strip.current.clientWidth * 0.8, behavior: 'smooth' });
    const arrow = 'absolute top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow-md transition hover:bg-white';

    return (
        <div className="relative">
            {images.length > 4 ? (
                <>
                    <button type="button" aria-label="Previous photos" onClick={() => scroll(-1)} className={cn(arrow, 'left-1')}>
                        <LeftOutlined />
                    </button>
                    <button type="button" aria-label="Next photos" onClick={() => scroll(1)} className={cn(arrow, 'right-1')}>
                        <RightOutlined />
                    </button>
                </>
            ) : null}
            <div ref={strip} className="flex gap-3 overflow-x-auto scroll-smooth pb-1 [scrollbar-width:thin]">
                {images.map((image, i) => (
                    <button
                        key={image.id}
                        type="button"
                        onClick={() => onSelect?.(image.id)}
                        title={image.name}
                        className={cn(
                            'relative w-[170px] shrink-0 overflow-hidden rounded-lg border-2 bg-white transition',
                            image.id === (activeKey ?? images[0]?.id) ? 'border-[#1450d8]' : 'border-slate-200 hover:border-slate-300'
                        )}
                    >
                        <img src={fileUrl(image.url)} alt={image.name} className="h-[110px] w-full bg-slate-100 object-cover" />
                        <span className="absolute top-1.5 left-1.5 rounded bg-[#1450d8] px-1.5 py-0.5 text-[8.5px] font-semibold text-white">
                            IMG_{String(i + 1).padStart(3, '0')}
                        </span>
                        {image.flagged ? <span className="absolute top-1.5 right-1.5 h-2.5 w-2.5 rounded-full border border-white bg-red-500" /> : null}
                    </button>
                ))}
            </div>
        </div>
    );
}
