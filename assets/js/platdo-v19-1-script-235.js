window.PlatdoReleaseData.unshift({
  "id": "v16-3-fixes",
  "version": 16.3,
  "date": "2026-11-27",
  "major": false,
  "title": "Fixes: the menu drone, Estates pictures, plane collision, lit rooms and smoother online walking",
  "thumbnail": "assets/images/50ecd6254f81bc8011e1.jpg",
  "thumbnailAlt": "The City menu with the player standing on a flying drone under their name",
  "summary": "The second batch of fixes from your list: you stand on a flying drone under your name on the City menu, every Estates listing has pictures, Wokstar has a drive-through board like the others, planes hit things with every part, homes are properly lit inside at night and your own walking online shows at once.",
  "sections": [
    {
      "title": "The menu and names",
      "items": [
        "On the City menu your own character now stands on a flying drone just under your name, in the clothes you are wearing. It stays steady while the City behind fades from view to view.",
        "Online, every player shows the nickname from their account over their head. The names are now a little bigger, on a soft dark background, so they read easily over a bright street or sky."
      ]
    },
    {
      "title": "Platdo Estates",
      "items": [
        "Every listing has pictures now. The six hill mansions have six each: the garden side with the pool, the front from Highcrest Drive, the living room, the kitchen, the main bedroom and one more room.",
        "All 73 houses' pictures from the street were taken again (many houses have moved since the old ones were taken), and 26 Lantern Street has its first."
      ]
    },
    {
      "title": "Drive-throughs",
      "items": [
        "All fifteen menu boards you sent are on their drive-throughs (checked at all 60 of them). Wokstar came later and had no board of its own, so it now has one in the same layout, with its own dishes, on the screen and on the wall."
      ]
    },
    {
      "title": "Planes",
      "items": [
        "Planes hit things with every part now: the nose, both wings from root to tip, the tailplane, the fin and the wheels, not just the middle of the plane. Flown into a building, a plane stops with its nose at the wall instead of 4 m inside it.",
        "People walking into a parked plane's wing are stopped by it, a car driving into a wing hits it, and bullets hit the wings and tail too.",
        "A wingtip, the nose or the tail that touches a hill or the ground while flying low damages the plane; at flying speed it is a crash, as against a building."
      ]
    },
    {
      "title": "Lights indoors",
      "items": [
        "Homes are lit inside: the houses, the apartments, the hill mansions and the shelter now get the same warm indoor light as the stores, and their room lamps are about four times as bright at night, so rooms are easy to see after dark.",
        "Every room in the hill mansions has a ceiling light now (they had none)."
      ]
    },
    {
      "title": "Smoother online",
      "items": [
        "Your own walking, running and jumping show on your screen at once instead of waiting for the host. In a test with a host far away (0.12 s for each round trip) you start moving on screen about 0.1 s sooner. The host still decides where you are: the tiny differences (about 1 cm) are blended away, so you never see a jump.",
        "In a vehicle, sitting, swimming, ragdolling, or with the phone or a drone open, you are drawn from the host's updates as before.",
        "Checked against the real host: updates every 67 ms, other players drawn without stalls, the host steady at about 5.5 ms a step."
      ]
    },
    {
      "title": "Good to know",
      "items": [
        "Use the new V16.3 multiplayer server zip: plane collision and the quicker walking are handled by the host. With an older server the game works as before, without the quicker walking.",
        "This file starts on a fresh save, like every new file."
      ]
    }
  ]
});
