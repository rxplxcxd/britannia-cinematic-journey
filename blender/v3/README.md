# Britannia v3 (Blender, staging - not yet active in manifest)

Built by `python blender/v3/britannia_v3.py <out_dir>` (Blender 5.x as Python module). v1/v2 stay untouched; `manifest.json` still points to `britannia_high.glb`.

Sources: Sir Victor Shepheard, *H.M. Yacht Britannia*, Institution of Naval Architects 1954 (dimensions, deck layout, boats, anchors, bulwarks, masts); Royal Yacht Britannia Trust room pages; Wikimedia Commons photographs for visual checks.

## Files
- `public/models/britannia_v3.glb` - full ship incl. navigable interiors (~74k tris, 151 meshes, 37 materials)
- `public/models/britannia_v3_exterior.glb` - exterior only (performance / distant shots)
- `public/models/britannia_v3_blueprint.json` - blueprint line segments (profile, stations, waterlines) in glTF space for THREE.LineSegments and line-draw animation

## Conventions
glTF Y-up, bow = +Z, port = +X, waterline y = 0, metres, LOA 125.65 m. Every mesh carries extras: `assembly_group`, `assembly_order`, `deck_level`, `explode_offset` [x,y,z], `bbox_center`; house walls split into `_Port`/`_Starboard` (`cutaway_side`) for deck cutaways.
- Hinged parts with origin on the hinge: `Door_StateEntrance_*` (rotate local Y), `Mast_Main_HingedTop` (top 20 ft lowers for bridges).
- Clock: `Clock_Hand_Hour`, `Clock_Hand_Minute` origin at dial centre, preset to 15:01; clockwise = +rotation.z.
- `Map_Surface_ChartTable`: UV 0..1 rectangle for the world-map texture (map reveal).
- `Radar_Type974`: rotate about mast axis.

## Groups
GRP_Boats, GRP_DeckEquipment, GRP_DeckFurniture, GRP_Funnel, GRP_Hull, GRP_Interior, GRP_Masts, GRP_Portholes, GRP_Propulsion, GRP_Railings, GRP_Superstructure

## Interiors
INT_Anteroom, INT_Bridge, INT_ChartHouse, INT_CrewMess, INT_RoyalBedroom_Port, INT_RoyalBedroom_Starboard, INT_SittingRoom_Port, INT_SittingRoom_Starboard, INT_StateDiningRoom, INT_StateDrawingRoom, INT_SunLounge, INT_Vestibule, INT_Wheelhouse

## Anchors (camera choreography)
ANCHOR_bow, ANCHOR_bridge, ANCHOR_chart_table, ANCHOR_clock, ANCHOR_deck_entry, ANCHOR_funnel, ANCHOR_hull_track, ANCHOR_hull_track_end, ANCHOR_hull_track_start, ANCHOR_int_anteroom, ANCHOR_int_bridge, ANCHOR_int_corridor_end, ANCHOR_int_corridor_start, ANCHOR_int_crew_mess, ANCHOR_int_dining_room, ANCHOR_int_drawing_room, ANCHOR_int_royal_corridor, ANCHOR_int_sun_lounge, ANCHOR_int_vestibule, ANCHOR_int_wheelhouse, ANCHOR_interior_door, ANCHOR_porthole_01, ANCHOR_stern, ANCHOR_window_drawing_room
