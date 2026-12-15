// The address of the page of a professional on the site (the link that is shared): https://findyourbeauty.com.br/explorar/ID
export const professionalLink = (siteUrl: string, id: string) =>
  `${siteUrl.replace(/\/$/, '')}/explorar/${id}`;
