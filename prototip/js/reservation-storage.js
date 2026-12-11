
// Ključ, pod katerim shranjujemo rezervacije.
const RESERVATIONS_KEY = "bigdeal-reservations";


// Pridobivanje vseh shranjenih rezervacij.
function getReservations() {

    const data = localStorage.getItem(RESERVATIONS_KEY);

    return data ? JSON.parse(data) : [];
}


// Shranjevanje rezervacij.
function saveReservations(reservations) {

    localStorage.setItem(
        RESERVATIONS_KEY,
        JSON.stringify(reservations)
    );
}


// Izračun trenutno razpoložljive količine za določeno ponudbo; izračunati koliko izdelkov je še mogoče rezervirati/preostala zaloga.
function getAvailableQuantity(offer) {

    const reservations = getReservations();

    const reservedQuantity = reservations
        .filter(reservation =>// rezervacija more pripadati ponudbi ki jo trenutno preverjamo
            reservation.offerId === offer.id &&
            //rezervacija more iti potrjena ali zaključena s prevzemom
            (
                reservation.status === "CONFIRMED" ||
                reservation.status === "COMPLETED"
            )
        )//seštevanje količine rezerviranih izdelkov
        .reduce((sum, reservation) =>
            sum + reservation.quantity, 0
        );
//preostala zaloga
    return Math.max(0, offer.quantity - reservedQuantity);
}


// Pridobivanje ponudbe s posodobljeno/razpoložljivo zalogo.
function getOfferWithStock(offerId) {
// Poisce prvo ponudbo, pri kateri je ID enak podanemu ID-ju
    const offer = getAllOffers().find(
        item => item.id === offerId
    );

    if (!offer) {
        return undefined;
    }

    if (offer.type === "RESERVABLE") {

        return {
            ...offer,
            quantity: getAvailableQuantity(offer)
        };
    }

    return { ...offer };
}


// Ustvarjanje rezervacije.
function createReservation(offerId, quantity, pickupSlot) {
//pridobimo ponudbo ki že vsebuje posodobljeno zalogo
    const offer = getOfferWithStock(offerId);

    if (!offer ||
        offer.type !== "RESERVABLE" ||
        offer.status !== "ACTIVE") {

        throw new Error(
            "Ponudbe ni mogoče rezervirati."
        );
    }

    if (!Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > offer.quantity) {

        throw new Error(
            "Izbrana količina ni več na voljo."
        );
    }
//get foo vrne dovoljene termine prevzema, find preveri ali se termin ki ga je izbral uporabnik nahaja med dovoljenimi termini
    const selectedOption = getPickupOptions(offer).find(
    slot => slot.value === pickupSlot
    );
//preprečevanje rezervacije neobstoječega ali preteklega termina
    if (!selectedOption) {

        throw new Error(
            "Izbrani termin prevzema ni več veljaven."
        );
    }

    const reservations = getReservations();
//pridobimo vse rezervacije, nato z map izluščimo ID-je ;math.max poišče največje število; z dodatkom +1 dobimo naslednji ID
    const id = Math.max(
        0,
        ...reservations.map(item => item.id)
    ) + 1;

    

    const reservation = {

        id: id,
        offerId: offer.id,
        businessId: offer.businessId,
        userId: null,

        offerTitle: offer.title,
        quantity: quantity,

        pickupDate: selectedOption.pickupDate,
        pickupSlot: selectedOption.pickupSlot,

        unitOriginalPrice: offer.originalPrice,
        unitDiscountedPrice: offer.discountedPrice,

        totalPrice: Number(
            (offer.discountedPrice * quantity).toFixed(2)
        ),

        status: "CONFIRMED",
        qrToken: `BIGDEAL-DEMO-${id}`,

        createdAt: new Date().toISOString(),
        completedAt: null
    };

    reservations.push(reservation);

    saveReservations(reservations);

    return reservation;
}

// Pridobivanje ponudb, ki jih je ustvaril ponudnik.
function getCreatedOffers() {

    const data = localStorage.getItem("bigdeal-created-offers");

    return data ? JSON.parse(data) : [];
}


// Združevanje demonstracijskih in novih ponudb.
function getAllOffers() {
// bigdealmockdata.offers so ponudbe iz datoteke mock-data.js
    const mockOffers = window.BigDealMockData.offers;
    const createdOffers = getCreatedOffers();//pridobi ponudbe iz localstorage
//preverjanje veljavnosti
    const now = new Date();

    const updatedOffers = createdOffers.map(offer => {

        const isActive =
            new Date(offer.startDate) <= now &&
            new Date(offer.endDate) >= now;

        return {
            ...offer,
            status: isActive ? "ACTIVE" : "INACTIVE"
        };
    });

    return [...mockOffers, ...updatedOffers];
}
// Pridobivanje razpoložljivih terminov prevzema. pripraviti termine prevzema za prikaz na rezervacijskem zaslonu
function getPickupOptions(offer) {
//pridobivanje terminov
    let slots = offer.pickupSlots;

    // Za stare demonstracijske ponudbe pripravimo
    // tri privzete termine za naslednji dan.
    if (!Array.isArray(slots)) {
//tabela predstavlja začetne ure
//map gre čez vsako vrednost in ustvari objekt termina
        slots = [10, 12, 16].map(hour => {

            const start = new Date();
            //datum premakne na jutri
            start.setDate(start.getDate() + 1);
//nastavi uro, minute, sekunde in milisekunde
            start.setHours(hour, 0, 0, 0);

            const end = new Date(start);
            //konec prevzema nasstavi eno uro po začetku
            end.setHours(hour + 1);

            return {
                startTime: start.toISOString(),
                endTime: end.toISOString()
            };
        });
    }
//filter izloči neveljavne termine
    return slots
        .filter(slot => {

            const start = new Date(slot.startTime);
            const end = new Date(slot.endTime);
//začetek termina more biti v prihodnosti && konec termina pozneje kot začetek; če je termin že potekel ga uporabnik ne bo mogel izbrati
            return start > new Date() && end > start;
        })
        .map(slot => {

            const start = new Date(slot.startTime);
            const end = new Date(slot.endTime);

            //7.12.2026
            const date = start.toLocaleDateString("sl-SI");
            //10:00
            const startTime = start.toLocaleTimeString("sl-SI", {
                hour: "2-digit",
                minute: "2-digit"
            });
            //10:00
            const endTime = end.toLocaleTimeString("sl-SI", {
                hour: "2-digit",
                minute: "2-digit"
            });

            const endDate = end.toLocaleDateString("sl-SI");

            const time = date === endDate
                ? `${startTime}–${endTime}`
                : `${startTime}–${endDate} ${endTime}`;

            return {
                value: `${slot.startTime}|${slot.endTime}`,
                label: `${date}, ${time}`,
                pickupDate: date,
                pickupSlot: time
            };
        });
}