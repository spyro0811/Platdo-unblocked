window.PlatdoReleaseData.unshift({
  "id": "v22-1-frame-rate-bar-fix-striker-online",
  "version": 22.1,
  "date": "2026-11-30",
  "major": false,
  "title": "A smoother City, a bar fix and the Striker online",
  "thumbnail": "assets/images/f56ee5af3023326b575d.jpg",
  "thumbnailAlt": "Downtown Platdo City from above, with the far blocks drawn as merged pieces",
  "summary": "Platdo City runs much more smoothly: it does far less work for things that are too far away to see, and a slow moment no longer drags the frame rate down. Walking near a bar no longer throws you back to the title screen, and the Striker drone works in online rooms for everyone.",
  "sections": [
    {
      "title": "Frame rate",
      "items": [
        "In my test on this PC (High settings, in play), the frame rate at six busy places went from about 10 to 20 frames a second to 29 to 37: the start home 29, downtown 29, the beach front 29, the city centre 31 and Redbrick Heights 37. The busiest spot, Foundry Way by the beach, went to about 19 and is next in line.",
        "Cars, vans and bikes far away are no longer drawn (they were drawn out to the edge of the view, a few pixels big), and full-detail cars switch to their simple model much sooner on the Insane and Expert settings.",
        "The police stations, the hill villas, the banks and the poop alleys are drawn as one merged piece from a distance, like the starter home already was (some were 145 separate pieces).",
        "City blocks switch to their merged copy from 140 m instead of 220 m, and the sun's shadow covers a smaller area round you (sharper close up, far less to draw).",
        "People and traffic far from every player are worked out less often, and empty boats at rest far away simply float. Nobody can see the difference from there.",
        "A slow frame used to make the next one run up to six world steps to catch up, which made it slower still. Now it runs at most three, so the frame rate cannot spiral down.",
        "The main menu now uses your own graphics settings instead of always running at Insane."
      ]
    },
    {
      "title": "Fixed",
      "items": [
        "Walking near one of the new bars could throw you back to the title screen: the guests at the bar looked for a drink in the wrong part of the menu. They now order from the bar's own drinks, and the scenery of the places round you can no longer stop the game.",
        "Multiplayer: the host's people and traffic far from every player are worked out less often too, so the room host has more time to spare."
      ]
    },
    {
      "title": "Striker online",
      "items": [
        "The Striker drone now flies in online rooms for every player, as it already did in Solo Sandbox. The room host still sets off each Striker itself, exactly once, where it saw it hit. Free Cam stays the owner's."
      ]
    },
    {
      "title": "Notes",
      "items": [
        "This version comes with a new multiplayer server (the Striker for everyone, and the host's own frame-rate changes).",
        "This file starts on a fresh save, like every new file."
      ]
    }
  ]
});
