import { useEffect } from 'react';
import { PHOTO_CREDITS } from '../data/photoCredits';
import { PageBand } from '../components/portal';
import { wrap } from '../lib/portal';

/** Full attribution for every freely licensed photo used on the site (required by CC BY / CC BY-SA). */
export default function PhotoCredits() {
  useEffect(() => { document.title = 'Photo credits · Mountain Planet Nepal'; }, []);
  const rows = Object.entries(PHOTO_CREDITS).sort((a, b) => a[1].title.localeCompare(b[1].title));
  return (
    <div className="-mb-24 bg-white pb-24">
      <PageBand title="Photo credits" sub="Photos of places, festivals, villages and some hotels are by photographers who shared them on Wikimedia Commons under free licences. Thank you." crumbs={[{ label: 'Photo credits' }]} />
      <div className={`${wrap} mt-6 overflow-x-auto`}>
        <table className="w-full min-w-[640px] text-left text-[13.5px]">
          <thead className="border-b border-line text-[12px] uppercase tracking-wider text-muted">
            <tr><th className="py-2 pr-4">Photo</th><th className="py-2 pr-4">Subject</th><th className="py-2 pr-4">Photographer</th><th className="py-2 pr-4">Licence</th><th className="py-2">Source</th></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map(([slug, c]) => (
              <tr key={slug}>
                <td className="py-2 pr-4"><img src={c.img} alt="" loading="lazy" className="h-12 w-16 rounded object-cover" /></td>
                <td className="py-2 pr-4 font-semibold text-ink">{c.title}</td>
                <td className="py-2 pr-4 text-ink-soft">{c.artist || 'Unknown'}</td>
                <td className="py-2 pr-4">{c.licenseUrl ? <a href={c.licenseUrl} target="_blank" rel="noreferrer noopener" className="text-[#1A5FA8] hover:underline">{c.license}</a> : c.license}</td>
                <td className="py-2"><a href={c.page} target="_blank" rel="noreferrer noopener" className="text-[#1A5FA8] hover:underline">Wikimedia Commons</a></td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-4 text-xs text-muted">Photos were resized for the web. If you are a photographer and want a credit changed, please contact us.</p>
      </div>
    </div>
  );
}
