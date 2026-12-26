/** Who runs the site, as shown on the privacy and terms pages. What is empty is not shown. */
export const company = {
  name: "Netopsys",
  /** Read by a person: customers write here to see, correct or delete their data. */
  email: "",
  /** The registered postal address. */
  address: "",
};

if (!company.email || !company.address) console.warn("Fill in the email and address in Frontend/src/lib/company.ts before going live: the privacy policy and terms need them.");
