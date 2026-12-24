import { TOPPINGS } from "../../../src/looks/catalogue";
import { Studio, type Booking } from "./Studio";
import { ToppingPhotos } from "./ToppingPhotos";

/** What the Node side can ask the page to do. */
const desk = {
  open: async (booking: Booking) => void (window.studio = await Studio.open(booking)),
  photos: () => {
    const camera = new ToppingPhotos();
    return TOPPINGS.flatMap(({ shape }) => (shape === "none" ? [] : [[shape, camera.take(shape)] as const]));
  },
};

declare global {
  interface Window {
    desk: typeof desk;
    studio: Studio;
  }
}

window.desk = desk;
