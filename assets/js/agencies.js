/*
  Agency directory used by the "Find agent" button.

  Each agency:
    id          - short unique code, letters/numbers/dashes only
    name        - agency name shown to visitors
    logo        - logo image in assets/img/agencies/
    logoBg      - colour behind the logo (match the logo's background)
    description - short intro (one or two sentences)
    rentals     - number of rental listings (shown on the "Rentals" button)
    sales       - number of sale listings (shown on the "Sales" button)
    url         - the agency's page on Propertybook; "/to-rent" and
                  "/for-sale" are added to it for the Rentals / Sales buttons
    homes       - optional: keys of homes on THIS site the agency lists
                  ("courtyard", "garden", "riverside"). When set, "View agency"
                  shows those homes here instead of opening Propertybook.

  Listing counts were copied on 20 Dec 2026 and will drift; update them now and then.
*/
window.AGENCIES = [
  {
    id: "kennan-properties",
    name: "Kennan Properties",
    logo: "assets/img/agencies/kennan.png",
    logoBg: "#fef502",
    description:
      "Kennan Properties was launched in March 2004 by Patrick Kennan and is today one of the biggest real estate agencies in Zimbabwe.",
    rentals: 11,
    sales: 85,
    url: "https://www.propertybook.co.zw/listed-agencies/kennan-properties",
    homes: [],
  },
  {
    id: "pam-golding-properties",
    name: "Pam Golding Properties",
    logo: "assets/img/agencies/pam-golding.png",
    logoBg: "#004c1c",
    description:
      "Pam Golding Properties is recognised locally and internationally as one of Southern Africa's leading real estate groups.",
    rentals: 75,
    sales: 524,
    url: "https://www.propertybook.co.zw/listed-agencies/pam-golding-properties",
    homes: [],
  },
  {
    id: "fine-country",
    name: "Fine & Country",
    logo: "assets/img/agencies/fine-and-country.png",
    logoBg: "#ffffff",
    description:
      "Fine & Country Zimbabwe is part of the sub-Saharan arm of the internationally acclaimed realty brand.",
    rentals: 27,
    sales: 167,
    url: "https://www.propertybook.co.zw/listed-agencies/fine-country",
    homes: [],
  },
  {
    id: "rawson-properties",
    name: "Rawson Properties",
    logo: "assets/img/agencies/rawson.png",
    logoBg: "#fed504",
    description:
      "Rawson Properties Harare. Your Neighbourhood Experts. We assist people to sell, rent and value property.",
    rentals: 0,
    sales: 434,
    url: "https://www.propertybook.co.zw/listed-agencies/rawson-properties",
    homes: [],
  },
  {
    id: "property-shop",
    name: "Property Shop",
    logo: "assets/img/agencies/property-shop.png",
    logoBg: "#0c1e3a",
    description:
      "Our vision is to become Zimbabwe's leading brand for up-market real estate.",
    rentals: 24,
    sales: 57,
    url: "https://www.propertybook.co.zw/listed-agencies/property-shop",
    homes: [],
  },
  {
    id: "guest-and-tanner-real-estate",
    name: "Guest And Tanner Real Estate",
    logo: "assets/img/agencies/guest-and-tanner.png",
    logoBg: "#f8981d",
    description:
      "Guest and Tanner Real Estate is a household name proved to be reliable, honest, and committed.",
    rentals: 11,
    sales: 380,
    url: "https://www.propertybook.co.zw/listed-agencies/guest-and-tanner-real-estate",
    homes: [],
  },
  {
    id: "mac-homes-real-estate",
    name: "Mac-Homes Real Estate",
    logo: "assets/img/agencies/mac-homes.png",
    logoBg: "#0b2518",
    description:
      "Mac-Homes Real Estate was registered in 2002 as a real estate company with the Estate Agents Council.",
    rentals: 8,
    sales: 136,
    url: "https://www.propertybook.co.zw/listed-agencies/mac-homes-real-estate",
    homes: [],
  },
  {
    id: "plaza-properties",
    name: "Plaza Properties",
    logo: "assets/img/agencies/plaza.png",
    logoBg: "#040608",
    description:
      "At Plaza Properties, we believe that every property tells a story.",
    rentals: 11,
    sales: 142,
    url: "https://www.propertybook.co.zw/listed-agencies/plaza-properties",
    homes: [],
  },
];
