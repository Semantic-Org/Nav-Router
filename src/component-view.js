import { each } from './internal-helpers/utils.js';
import { View } from './view.js';

// the slots that a layout has read, by its component: it has a place for those
const slotsRead = new WeakMap();
const hasRead = ({ view }, slot) => slotsRead.get(view)?.has(slot);

// a view for a framework whose components take their slots as props, so a layout has a place for a slot when it reads it
export class ComponentView extends View {
  // the layout this view renders into, or null. a named slot goes to the nearest one that has a place for it
  // no layout has read anything before it renders, and an app mostly has one place for a slot, in its shell. so the
  // outermost gets it first, and placeSlots() brings it closer when a nearer layout turns out to have a place too
  findLayout() {
    const { ancestors, slot } = this;
    const isKin = (layout) => layout instanceof ComponentView;
    const layout = slot
      ? ancestors.find((above) => above.route.slots[slot] || hasRead(above, slot))
        ?? (this.findSlotElement() ? null : ancestors.findLast(isKin))
      : ancestors[0];
    return isKin(layout) ? layout : null;
  }

  // an integration calls it when this layout reads a slot that is empty there. it gives nothing back, as the slot did
  noteSlot(slot) {
    const { router, view } = this;
    // not on a server, where the next request would begin with another layout than a browser does
    if (router.navigator.attached && !hasRead(this, slot)) {
      slotsRead.set(view, new Set(slotsRead.get(view)).add(slot));
      // before the next paint
      queueMicrotask(() => placeSlots(router));
    }
  }
}

// makes each view again that belongs in another layout than the one it is in
const placeSlots = (router) => {
  each(router.page?.activeRoutes, ({ route: { rendered } }) => {
    each(rendered?.slots, (view, slot) => {
      if (view instanceof ComponentView && view.target !== view.findSlot()) {
        const { context, placement } = view;
        router.batch(() => {
          router.destroyView({ rendered: view });
          rendered.slots[slot] = router.createView({ view: view.view, placement, context });
        });
      }
    });
  });
};
