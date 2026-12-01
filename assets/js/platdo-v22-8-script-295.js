window.PlatdoReleaseData.unshift({
  "id": "v22-2-smoother-refill-ammo-dark-web",
  "version": 22.2,
  "date": "2026-11-30",
  "major": false,
  "title": "Smoother again, Refill all ammo and a steady Dark Web",
  "thumbnail": "assets/images/31f1cb80c6e98cea8a5e.jpg",
  "thumbnailAlt": "The beach front and the town of Platdo City from above",
  "summary": "A second pass on frame rate, a button that refills all your guns' ammunition at once with the total price on it, and the Dark Web app no longer jumps back to the top while you scroll.",
  "sections": [
    {
      "title": "Frame rate",
      "items": [
        "In my test on this PC (High settings, in play) the frame rate rose again: the start home 48, Redbrick Heights 50, the city centre 44, downtown 33, the beach front 30 and Foundry Way by the beach 29 frames a second (V22.0 was about 10 to 20, V22.1 19 to 37).",
        "Small loose pieces far away (signs, street-lamp light pools, little boxes: about 900 of them) are left out while they would only be a few pixels big.",
        "City blocks switch to their merged copy from 110 m (was 140 m).",
        "People more than 110 m from every player work out their walk every third step (was 160 m), bumps are not tested beyond 130 m (was 170 m), far traffic steps half as often beyond 200 m (was 240 m) and empty boats at rest beyond 100 m simply float. The room host does the same."
      ]
    },
    {
      "title": "Gun store",
      "items": [
        "The Ammunition section has a Refill all ammo button with the total price on it: it buys, for every gun you own, as many whole packs as fit in its reserve, then tells you how many packs it bought and what they cost. Online it buys them through the room host like the Buy button."
      ]
    },
    {
      "title": "Fixed",
      "items": [
        "The Dark Web app jumped back to the top while you scrolled (the page redraws itself every second and whenever new offers arrive). It keeps your place now."
      ]
    },
    {
      "title": "Notes",
      "items": [
        "This version comes with a new multiplayer server (the host's own frame-rate changes).",
        "This file starts on a fresh save, like every new file."
      ]
    }
  ]
});
