extends Node2D

const WOLF = preload("res://assets/charisma.webp")
const YARD := 2120.0
const SCREEN := Vector2(1000, 600)
const STAGES := [
	"Converse com Nara no portão",
	"Use Sabedoria diante da névoa",
	"Cruze a ponte usando a Guarda",
	"Derrote o Veado de Vidro",
	"Conjure perto do altar",
	"Missão concluída"
]
const NARA := Vector2(218, 335)
const VEIL := Vector2(590, 327)
const WARD := Vector2(1010, 325)
const BOSS_HOME := Vector2(1460, 320)
const MIRROR := Vector2(1604, 365)
const ALTAR := Vector2(1920, 325)
const CAMP := Vector2(95, 334)
var player := CAMP
var move := Vector2.ZERO
var facing := Vector2.RIGHT
var enemy := BOSS_HOME
var enemy_target := Vector2.LEFT
var enemy_state := "dormindo"
var enemy_clock := 0.0
var enemy_hp := 3
var hit_this_dash := false
var stage := 0
var hp := 5
var elapsed := 0.0
var guard := 0.0
var guard_cd := 0.0
var slash := 0.0
var slash_cd := 0.0
var invulnerable := 0.0
var wisdom := 0.0
var cast := 0.0
var message := "Nara espera no portão. Aproxime-se e pressione E."
var camera_x := 0.0
var trees: Array[Vector3] = []
var flecks: Array[Vector2] = []
var boss_texture: Texture2D

func _ready() -> void:
	if ResourceLoader.exists("res://assets/veado.webp"):
		boss_texture = load("res://assets/veado.webp")
	var rng := RandomNumberGenerator.new()
	rng.seed = 356
	for index in 140:
		var x := rng.randf_range(15, YARD - 15)
		var y := rng.randf_range(128, 216) if index % 2 == 0 else rng.randf_range(411, 548)
		trees.append(Vector3(x, y, rng.randf_range(14, 36)))
	for index in 185:
		flecks.append(Vector2(rng.randf_range(0,YARD),rng.randf_range(138,525)))
	queue_redraw()

func restart() -> void:
	player = CAMP
	move = Vector2.ZERO
	facing = Vector2.RIGHT
	enemy = BOSS_HOME
	enemy_target = Vector2.LEFT
	enemy_state = "dormindo"
	enemy_clock = 0.0
	enemy_hp = 3
	hit_this_dash = false
	stage = 0
	hp = 5
	elapsed = 0.0
	guard = 0.0
	guard_cd = 0.0
	slash = 0.0
	slash_cd = 0.0
	invulnerable = 0.0
	wisdom = 0.0
	cast = 0.0
	camera_x = 0.0
	message = "Nara espera no portão. Aproxime-se e pressione E."

func _unhandled_key_input(event: InputEvent) -> void:
	if not event is InputEventKey or not event.pressed or event.echo:
		return
	match event.physical_keycode:
		KEY_R: restart()
		KEY_E: interact()
		KEY_Q: use_wisdom()
		KEY_SPACE: use_guard()
		KEY_F: use_claw()
		KEY_C: use_magic()

func interact() -> void:
	if stage == 0 and hp > 0 and player.distance_to(NARA) < 100:
		stage = 1
		message = "Nara: Leve o Orbe Lunar. As marcas na névoa parecem suas, mas apontam para a vila."

func use_wisdom() -> void:
	if hp <= 0 or stage >= 5:
		return
	wisdom = 0.8
	if stage == 3 and player.distance_to(MIRROR) < 135:
		message = "O espelho prende o veado. Atraia a investida contra ele e saia da trajetória."
	if stage == 1 and player.distance_to(VEIL) < 120:
		stage = 2
		message = "A Sabedoria revelou pegadas e uma passagem. Proteja-se ao cruzar a onda na ponte."

func use_guard() -> void:
	if hp > 0 and stage < 5 and guard_cd <= 0.0:
		guard = 0.95
		guard_cd = 1.5

func use_claw() -> void:
	if hp <= 0 or stage >= 5 or slash_cd > 0.0:
		return
	slash = 0.4
	slash_cd = 0.58
	if stage != 3 or player.distance_to(enemy) >= 108:
		return
	if enemy_state != "exposto":
		message = "O veneno da névoa endurece o vidro. Veja as galhadas acenderem após a investida."
		return
	enemy_hp -= 1
	if enemy_hp <= 0:
		free_guardian("O vidro se partiu. O veado se liberta, e o caminho do altar se abre.")
	else:
		enemy_state = "recuando"
		enemy_clock = 0.5
		message = "Garra Lunar acertou. Espere a próxima abertura."

func use_magic() -> void:
	if hp <= 0 or stage >= 5:
		return
	cast = 0.72
	if stage == 4 and player.distance_to(ALTAR) < 125:
		stage = 5
		message = "O altar respondeu. Seu feixe revelou espelhos virados: a luz foi desviada para além da vila."

func _physics_process(delta: float) -> void:
	elapsed += delta
	guard = maxf(0, guard - delta)
	guard_cd = maxf(0, guard_cd - delta)
	slash = maxf(0, slash - delta)
	slash_cd = maxf(0, slash_cd - delta)
	invulnerable = maxf(0, invulnerable - delta)
	wisdom = maxf(0, wisdom - delta)
	cast = maxf(0, cast - delta)
	if hp > 0 and stage < 5:
		move = Vector2(
			float(Input.is_physical_key_pressed(KEY_D) or Input.is_physical_key_pressed(KEY_RIGHT)) - float(Input.is_physical_key_pressed(KEY_A) or Input.is_physical_key_pressed(KEY_LEFT)),
			float(Input.is_physical_key_pressed(KEY_S) or Input.is_physical_key_pressed(KEY_DOWN)) - float(Input.is_physical_key_pressed(KEY_W) or Input.is_physical_key_pressed(KEY_UP))
		).normalized()
		if move != Vector2.ZERO:
			facing = move
		advance_player(move * (176.0 if guard > 0.0 else 240.0) * delta)
		advance_enemy(delta)
		camera_x = clampf(player.x - SCREEN.x * 0.38, 0.0, YARD-SCREEN.x)
	else:
		move = Vector2.ZERO
	queue_redraw()

func advance_player(offset: Vector2) -> void:
	var proposed := player + offset
	proposed.x = clampf(proposed.x, 41.0, YARD-49.0)
	proposed.y = clampf(proposed.y, 245.0, 407.0)
	if stage == 2 and proposed.x >= WARD.x - 100.0 and guard > 0.0:
		stage = 3
		enemy_state = "caçando"
		enemy_clock = 0.82
		message = "Nara baixou a cancela. Bloqueie a investida do Veado de Vidro e ataque quando as galhadas brilharem."
	var limit := YARD
	match stage:
		0: limit = 335.0
		1: limit = VEIL.x+14.0
		2: limit = WARD.x-76.0
		3: limit = 1690.0
	proposed.x = minf(proposed.x, limit)
	if stage == 3 and proposed.x > 1240.0 and enemy_state != "disparando":
		var gap := proposed - enemy
		if gap.length() < 36.0:
			proposed = enemy + (gap.normalized() if gap != Vector2.ZERO else Vector2.LEFT) * 36.0
	player = proposed

func advance_enemy(delta: float) -> void:
	if stage != 3 or player.x < 1234.0:
		return
	enemy_clock -= delta
	match enemy_state:
		"caçando":
			enemy = enemy.move_toward(player, delta*69.0)
			if enemy_clock <= 0.0:
				enemy_state = "anunciando"
				enemy_target = enemy.direction_to(player)
				enemy_clock = 0.68
		"anunciando":
			if enemy_clock <= 0.0:
				enemy_state = "disparando"
				hit_this_dash = false
				enemy_clock = 0.36
		"disparando":
			enemy += enemy_target * (delta*420.0)
			enemy.x = clampf(enemy.x,1250.0,1645.0)
			enemy.y = clampf(enemy.y,245.0,410.0)
			if enemy.distance_to(MIRROR) < 42.0:
				free_guardian("A investida quebrou o espelho. O veado está livre, e o altar pode ser reacendido.")
				return
			if not hit_this_dash and enemy.distance_to(player) < 50.0:
				hit_this_dash = true
				if guard > 0.0:
					enemy_clock = 0.0
					message = "A Guarda deteve a investida. Use a Garra Lunar agora!"
				else:
					wound()
			if enemy_clock <= 0.0:
				enemy_state = "exposto"
				enemy_clock = 1.5
		"exposto", "recuando":
			if enemy_clock <= 0.0:
				enemy_state = "caçando"
				enemy_clock = 0.7

func free_guardian(line: String) -> void:
	stage = 4
	enemy_state = "liberto"
	message = line

func wound() -> void:
	if invulnerable > 0.0:
		return
	hp -= 1
	invulnerable = 0.9
	message = "O casco raspando anuncia a investida. Use Espaço para erguer a Guarda."
	if hp <= 0:
		message = "A névoa tomou a trilha. Pressione R para reiniciar."

func _draw() -> void:
	draw_rect(Rect2(Vector2.ZERO, SCREEN), Color("#10101a"))
	draw_circle(Vector2(786,112),62,Color("#272439"))
	draw_circle(Vector2(786,112),47,Color("#4b405e"))
	draw_circle(Vector2(786,112),33,Color("#e7dcfa"))
	draw_rect(Rect2(0,151,1000,412), Color("#181523"))
	draw_rect(Rect2(0,222,1000,209), Color("#2b2238"))
	draw_rect(Rect2(0,235,1000,185), Color("#30283f"))
	draw_line(Vector2(0,231),Vector2(1000,231),Color("#453750"),2.0)
	draw_line(Vector2(0,425),Vector2(1000,425),Color("#453750"),2.0)

	for bit in flecks:
		var point := bit-Vector2(camera_x,0)
		if point.x > -10 and point.x < SCREEN.x+10:
			draw_circle(point, 1.4, Color("#695678"))
	for tree in trees:
		var at := Vector2(tree.x-camera_x,tree.y)
		if at.x > -50 and at.x < SCREEN.x+50:
			paint_tree(at,tree.z)

	paint_areas()
	paint_nara(screen_point(NARA))
	paint_altar(screen_point(ALTAR))
	if stage >= 3 and stage < 5:
		paint_enemy(screen_point(enemy))
	paint_wolf(screen_point(player))
	paint_interface()

func screen_point(world: Vector2) -> Vector2:
	return world - Vector2(camera_x,0)

func paint_tree(at: Vector2, size: float) -> void:
	draw_circle(at + Vector2(2,4),size*1.04,Color("#15131e"))
	draw_circle(at,size,Color("#211929"))
	draw_circle(at-Vector2(size*.16,size*.24),size*.73,Color("#2b2035"))
	draw_arc(at-Vector2(2,4),size*.75,3.4,5.5,12,Color("#3b2c4b"),1.2,true)

func paint_areas() -> void:
	var veil := screen_point(VEIL)
	var ward := screen_point(WARD)
	var boss := screen_point(BOSS_HOME)
	for mark in [[218.0,"PORTÃO"],[590.0,"FLORESTA"],[1010.0,"PONTE"],[1460.0,"CLAREIRA"],[1920.0,"SANTUÁRIO"]]:
		var x := float(mark[0])-camera_x
		if x > -100 and x < SCREEN.x+100:
			draw_line(Vector2(x,207),Vector2(x,221),Color("#d2b2e6"),1.0)
			caption(str(mark[1]),Vector2(x-36,199),12,Color("#c4a8d4"))
	if stage < 2:
		for i in 10:
			var fog := veil + Vector2(sin(elapsed*.9+i)*13.0,(i-4.5)*19.0)
			draw_circle(fog,31.0+float(i%3)*5.0,Color(0.59,0.46,0.70,0.19))
	elif stage == 2:
		for i in 5:
			var print_at := veil + Vector2(-42.0+float(i)*24.0,17.0*sin(float(i)*1.3))
			draw_circle(print_at,4.0,Color("#cba6ef"))
			draw_circle(print_at-Vector2(5,4),2.0,Color("#d7b7f3"))

	draw_rect(Rect2(ward.x-71,242,132,164),Color("#473949"))
	for i in 9:
		var x := ward.x-69.0+float(i)*15.0
		draw_line(Vector2(x,248),Vector2(x,401),Color("#67546a"),2.0)
	if stage == 2:
		var amplitude := 12.0*sin(elapsed*4.4)
		draw_rect(Rect2(ward.x-111+amplitude,239,23,169),Color(0.62,0.47,0.90,0.23))
		draw_line(Vector2(ward.x-100+amplitude,244),Vector2(ward.x-100-amplitude,402),Color("#d9b5f7"),2.0,true)
	if stage == 3 or stage == 4:
		draw_arc(boss,156,0,TAU,60,Color("#42354f"),2.0,true)
	if stage == 3:
		var mirror := screen_point(MIRROR)
		draw_rect(Rect2(mirror.x-12,mirror.y-28,24,49),Color("#7b5896"))
		draw_rect(Rect2(mirror.x-8,mirror.y-24,16,41),Color("#b18bc9"))
		draw_line(mirror+Vector2(-6,9),mirror+Vector2(6,-15),Color("#dcc5eb"),1.5,true)
		caption("ESPELHO",mirror+Vector2(-23,42),10,Color("#dac0e6"))

func paint_nara(at: Vector2) -> void:
	draw_circle(at+Vector2(0,15),19,Color("#201826"))
	draw_colored_polygon(PackedVector2Array([at+Vector2(-15,18),at+Vector2(-12,-6),at+Vector2(0,-15),at+Vector2(13,-7),at+Vector2(16,18)]),Color("#78526f"))
	draw_circle(at-Vector2(0,12),8,Color("#dfb99c"))
	draw_circle(at+Vector2(18,-3),11,Color(0.86,0.60,0.36,0.24))
	draw_circle(at+Vector2(18,-3),5,Color("#f7d489"))
	if stage == 0:
		caption("NARA  [E]",at+Vector2(-32,46),13,Color("#f3d2a2"))

func paint_altar(at: Vector2) -> void:
	draw_circle(at,87,Color(0.74,0.51,0.89,0.08))
	draw_arc(at,67,0,TAU,48,Color("#69517f"),2.0,true)
	draw_arc(at,52,0,TAU,48,Color("#69517f"),1.0,true)
	draw_colored_polygon(PackedVector2Array([at+Vector2(0,-43),at+Vector2(19,15),at+Vector2(0,38),at+Vector2(-19,15)]),Color("#715589"))
	draw_colored_polygon(PackedVector2Array([at+Vector2(0,-37),at+Vector2(7,9),at+Vector2(0,23),at+Vector2(-7,9)]),Color("#f3d2ff") if stage >= 5 else Color("#ad83c8"))
	if stage >= 5:
		draw_colored_polygon(PackedVector2Array([at+Vector2(-14,-32),at+Vector2(-285,-205),at+Vector2(170,-205),at+Vector2(13,-32)]),Color(0.8,0.62,0.93,0.23))
	if stage == 4:
		caption("ALTAR  [C]",at+Vector2(-40,106),13,Color("#f3cfff"))

func paint_enemy(at: Vector2) -> void:
	if enemy_state == "liberto":
		return
	draw_circle(at,42,Color(0.22,0.16,0.29,0.8))
	if enemy_state == "anunciando":
		draw_line(at,at+enemy_target*175.0,Color("#e5ac84"),2.0,true)
		draw_arc(at,52,0,TAU,34,Color("#efb388"),2.5,true)
	if enemy_state == "exposto":
		draw_circle(at,52,Color(0.79,0.62,0.98,0.22))
		draw_arc(at,51,0,TAU,34,Color("#e9c9ff"),2.5,true)
	if boss_texture:
		var size := boss_texture.get_size()
		var scale_factor := minf(141.0/size.x, 114.0/size.y)
		size *= scale_factor
		draw_texture_rect(boss_texture,Rect2(at-Vector2(size.x*.5,size.y-22.0),size),false)
	else:
		draw_circle(at-Vector2(3,5),23,Color("#514162"))
		draw_circle(at-Vector2(16,19),15,Color("#73618a"))
		for side in [-1.0,1.0]:
			var horn := at+Vector2(-16.0+side*20,-54)
			draw_line(at+Vector2(-17,-24),horn,Color("#d6b6f3"),4.0,true)
			draw_line(horn+Vector2(0,4),horn+Vector2(side*10,-9),Color("#d6b6f3"),3.0,true)
	draw_rect(Rect2(at.x-30,at.y-71,60,5),Color("#221929"))
	draw_rect(Rect2(at.x-30,at.y-71,20.0*enemy_hp,5),Color("#d49eec"))

func paint_wolf(at: Vector2) -> void:
	draw_circle(at+Vector2(0,15),25,Color(0.70,0.51,0.88,0.19))
	var row := 0
	var frame := int(elapsed*7.0)%6
	if move != Vector2.ZERO:
		if absf(move.x) >= absf(move.y):
			row = 1 if facing.x >= 0.0 else 2
			frame = int(elapsed*12.0)%8
		else:
			row = 9 if facing.y < 0.0 else 10
			frame = 0
			at.y -= absf(sin(elapsed*11.0))*5.0
	if guard > 0.0:
		row = 6
		frame = 3
	if wisdom > 0.0 or cast > 0.0:
		row = 7
		frame = int(elapsed*8.0)%6
	if slash > 0.0:
		row = 4
		frame = clampi(int((0.4-slash)*12.5),0,4)
	var tint := Color.WHITE
	if invulnerable > 0.0 and int(elapsed*20.0)%2 == 0:
		tint = Color("#ff9bc7")
	draw_texture_rect_region(WOLF,Rect2(at-Vector2(50,84),Vector2(100,108)),Rect2(frame*96,row*104,96,104),tint)
	if guard > 0.0:
		draw_arc(at-Vector2(0,15),40,0,TAU,38,Color("#dec0ff"),3.0,true)
	if slash > 0.0:
		var angle := facing.angle()
		draw_arc(at-Vector2(0,13),48,angle-1.04,angle+1.04,28,Color("#eee0ff"),3.6,true)
	if wisdom > 0.0:
		draw_arc(at, (0.9-wisdom)*150.0+14.0, 0, TAU, 38, Color(0.82,0.65,0.99,wisdom), 2.0, true)
	if cast > 0.0:
		var target := screen_point(ALTAR) if stage >= 4 and player.distance_to(ALTAR)<125.0 else at+facing*180.0
		draw_circle((at-Vector2(0,13)).lerp(target,1.0-cast/0.72),7.0,Color("#f4ddff"))

func paint_interface() -> void:
	draw_rect(Rect2(0,0,1000,86),Color("#15101f"))
	draw_line(Vector2(0,85),Vector2(1000,85),Color("#59406e"),1.0)
	caption("CHARISMA", Vector2(30,33), 26, Color("#f0deff"))
	caption("O JURAMENTO DA LUA VELADA", Vector2(30,57), 11, Color("#ba9bcf"))
	caption(STAGES[stage], Vector2(348,43), 22, Color("#f1dfff"))
	for i in 5:
		draw_circle(Vector2(874.0+22.0*i,36),6.0,Color("#f4b6cb") if i<hp else Color("#493443"))
	caption("VITALIDADE",Vector2(872,63),10,Color("#d8bbdc"))

	draw_rect(Rect2(0,494,1000,106),Color("#15101f"))
	draw_line(Vector2(0,494),Vector2(1000,494),Color("#59406e"),1.0)
	caption(message,Vector2(30,529),17,Color("#eddbf4"))
	caption("WASD / SETAS  Mover     E  Conversar     Q  Sabedoria     ESPAÇO  Guarda     F  Garra     C  Conjurar     R  Reiniciar",Vector2(30,570),14,Color("#c5aacc"))
	if hp <= 0 or stage == 5:
		draw_rect(Rect2(270,112,460,101),Color("#21162d"))
		var end_title := "A Luz de Freixo Baixo" if stage == 5 else "A trilha caiu na névoa"
		var end_detail := "Missão concluída · O portão da vila foi reaberto." if stage == 5 else "Pressione R para tentar de novo."
		caption(end_title,Vector2(304,151),25,Color("#fae7ff"))
		caption(end_detail,Vector2(304,184),16,Color("#d9bee7"))

func caption(value: String, at: Vector2, size: int, color: Color) -> void:
	draw_string(ThemeDB.fallback_font, at, value, HORIZONTAL_ALIGNMENT_LEFT, -1, size, color)
