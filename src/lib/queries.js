const teamFields = `
    _key,
    teamName,
    season,
    training,
    description,
    coach,
    contactEmail,
    contactPhone,
    "photoRef": photo
`;

export const teamsQuery = `*[_type == "side" && slug.current == "vare-lag"][0].teams[] {
  ${teamFields}
}`;

/** Alle nyheter, nyaste først */
export const allNyheterQuery = `*[_type == "nyhet"] | order(publishedAt desc) {
  title,
  "slug": slug.current,
  publishedAt,
  summary,
  "heroImageRef": heroImage
}`;

/** Enkelt nyheit etter slug */
export const nyhetBySlugQuery = `*[_type == "nyhet" && slug.current == $slug][0] {
  title,
  "slug": slug.current,
  publishedAt,
  summary,
  body,
  "heroImageRef": heroImage,
  metaDescription,
  "ogImageRef": ogImage
}`;

// Menyen og «Finn svar» deler éin førespurnad. Hent berre felta vi viser.
const directoryFields = `
  "pages": *[_type == "side" && defined(slug.current)]
    | order(coalesce(navigationOrder, 100) asc, title asc) {
      title, "slug": slug.current, navigationTitle, showInNavigation,
      slug.current == "kontakt" => {
        "contact": contactCards[0]{name, role, phone, email},
        body[_type == "block"]{_type, style, children[]{text}}
      },
      slug.current == "styre" => {boardMembers[]{name, role, phone, email}},
      slug.current == "om-klubben" => {clubFacts[]{label, value}, "players": notablePlayers[].name},
      slug.current in ["dokumenter", "utleie"] => {documents[]{title, url, year}},
      slug.current in ["utleie", "fair-play", "om-klubben"] => {
        "lead": body[_type == "block" && style == "normal"][0]{_type, children[]{text}}
      },
      slug.current == "utleie" => {"photo": heroImage}
    },
  "teams": ${teamsQuery},
  "news": *[_type == "nyhet" && defined(slug.current)] | order(publishedAt desc)[0...4] {
    title, "slug": slug.current, publishedAt, summary, "heroImageRef": heroImage
  }`;

export const directoryQuery = `{${directoryFields}}`;

/** Enkelt side etter slug */
export const sideBySlugQuery = `*[_type == "side" && slug.current == $slug][0] {
  title,
  "slug": slug.current,
  body,
  contactCards[] {
    name,
    role,
    phone,
    email,
    linkLabel,
    linkUrl
  },
  documents[] {
    title,
    year,
    url
  },
  clubFacts[] {
    label,
    value
  },
  milestones[] | order(year desc) {
    year,
    title,
    text
  },
  boardMembers[] {
    name,
    role,
    phone,
    email
  },
  notablePlayers[] {
    name,
    caps,
    clubs,
    description,
    "photoRef": photo
  },
  teams[] { ${teamFields} },
  "heroImageRef": heroImage,
  metaDescription,
  "ogImageRef": ogImage
}`;

// Første kontaktkort er hovudkontakten til klubben.
export const clubEmailQuery = `*[_type == "side" && slug.current == "kontakt"][0].contactCards[0].email`;
const siteFields = `facebookUrl, membershipUrl, "clubEmail": ${clubEmailQuery}`;
export const globalConfigQuery = `*[_id == "hjemmeside-singleton"][0] {
  ${siteFields}
}`;

export const homepageQuery = `{
  "home": *[_id == "hjemmeside-singleton"][0] {
    ${siteFields},
    invitation,
    sponsors[]{name, url, "logoRef": logo},
    "ogImageRef": ogImage,
    metaDescription
  },
  ${directoryFields}
}`;
