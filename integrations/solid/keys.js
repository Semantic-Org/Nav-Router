// whether solid's compiler gave the html from the server keys, to take it over by. a NavLink has one however the app
// was compiled, so where only links have them, nothing beside those links may lack one
export const hasKeys = (element, key) =>
  element.querySelector(`[${key}]:not(a)`)
  || (element.querySelector(`[${key}]`) && !element.querySelector(`:scope > :not([${key}], script, template)`));
