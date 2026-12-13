import { DestinationGrid, Journey } from '../components/Destinations';
import { PageBand } from '../components/portal';

export default function Destinations() {
  return (
    <div className="pb-8">
      <PageBand
        title="Destinations in Nepal"
        sub="Every place we travel to, with the altitude of its high point and the months it is best visited."
        crumbs={[{ label: 'Destinations' }]}
        img="/img/annapurna.jpg"
      />
      <DestinationGrid />
      <Journey />
    </div>
  );
}
