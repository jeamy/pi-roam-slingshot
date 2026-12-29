// The page's facet: the slingshot, held on every page, and its texts.

import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import { pageHold } from "@earendil-works/pi-roam/v1/web";
import { messages } from "./messages.ts";
import { SlingshotHold } from "./slingshot.tsx";

export default defineFacet((_host, self) => {
	self.contribute(Translations, messages.translations);
	pageHold(self, SlingshotHold);
});
