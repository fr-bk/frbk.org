// Send berre det som skal visast. Studio har også revisjonar, interne id-ar
// og gamle, skjulte felt som ikkje høyrer heime i ei førehandsvising.
export function previewFields(doc) {
  if (!doc) return null;
  const { _type, title, body, heroImage, slug } = doc;
  const page = { _type, title, body, heroImageRef: heroImage, slug: slug?.current };
  if (_type === "nyhet") {
    return { ...page, summary: doc.summary, publishedAt: doc.publishedAt };
  }
  if (_type === "hjemmeside") {
    return {
      _type,
      invitation: doc.invitation,
      sponsors: doc.sponsors?.map(({ name, logo }) => ({ name, logoRef: logo })),
    };
  }
  if (_type === "side") {
    const withPhoto = ({ photo, ...item }) => ({ ...item, photoRef: photo });
    return {
      ...page,
      contactCards: doc.contactCards,
      documents: doc.documents,
      clubFacts: doc.clubFacts,
      boardMembers: doc.boardMembers,
      notablePlayers: doc.notablePlayers?.map(withPhoto),
      teams: doc.teams?.map(withPhoto),
      milestones: doc.milestones?.slice().sort((a, b) => b.year - a.year),
    };
  }
  return null;
}
