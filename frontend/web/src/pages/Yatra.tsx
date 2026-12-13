import { useEffect } from 'react';
import { PageBand } from '../components/portal';
import { KailashPackages, SpecialYatra, TalkToExpert } from '../components/yatraSections';

/** All pilgrimage packages: Kailash Mansarovar and special yatras within Nepal. */
export default function Yatra() {
  useEffect(() => { document.title = 'Kailash Mansarovar Yatra 2027 & Nepal Pilgrimage Packages · Mountain Planet Nepal'; }, []);
  return (
    <div className="-mb-24 bg-white pb-24">
      <PageBand title="Kailash Mansarovar & Special Yatra" sub="Pilgrimage packages from Kathmandu and Nepalgunj: Kailash Mansarovar, Muktinath, Pashupatinath, Janakpur, Lumbini and more." crumbs={[{ label: 'Yatra' }]} />
      <KailashPackages />
      <SpecialYatra />
      <TalkToExpert />
    </div>
  );
}
