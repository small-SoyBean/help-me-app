class_name BodyMap
extends Control

@export var zoom_level: float = 3.2
@export var zoom_duration: float = 0.45
@export var focus_screen_x_ratio: float = 0.5

const EXPANDED_SHADE: float = 0.72
const SELECTED_SHADE: float = 1.0
const DEFAULT_TINT := Color(0.0, 0.0, 0.0, 1.0)
const SELECTED_TINT := Color("#2563eb")


var _default_pos: Vector2
var _default_scale: Vector2
var _focused_part: TextureButton = null
var _active_parent_limb: TextureButton = null
var _part_centers: Dictionary = {}

func _ready() -> void:
	_default_pos = position
	_default_scale = scale

func register_part_center(button: TextureButton, image: Image) -> void:
	var used_rect := Rect2(image.get_used_rect())
	var tex_size := Vector2(image.get_size())
	if tex_size.x > 0 and tex_size.y > 0 and used_rect.has_area():
		_part_centers[button] = used_rect.get_center() / tex_size
	else:
		_part_centers[button] = Vector2(0.5, 0.5)

func toggle_focus(button: TextureButton) -> void:
	if button.get_parent() is TextureButton:
		_focused_part = button
		_highlight_selected_subpart(button)
		return

	if _focused_part == button or _active_parent_limb == button:
		reset_zoom()
	else:
		focus_on_part(button)
	

func focus_on_part(button: TextureButton) -> void:
	_collapse_subparts()
	if _focused_part != null:
		_set_part_tint(_focused_part, DEFAULT_TINT)
	_focused_part = button
	
	var normalized_center: Vector2 = _part_centers.get(button, Vector2(0.5, 0.5))
	var btn_size := button.size
	var tex_size := button.texture_normal.get_size() if button.texture_normal else btn_size
	var scale_ratio := minf(btn_size.x / tex_size.x, btn_size.y / tex_size.y)
	var drawn_size := tex_size * scale_ratio
	var drawn_offset := (btn_size - drawn_size) / 2.0
	
	var limb_local_pos := button.position + drawn_offset + (normalized_center * drawn_size)
	var viewport_size := get_viewport_rect().size
	var target_screen_point := Vector2(viewport_size.x * focus_screen_x_ratio, viewport_size.y * 0.5)
	var target_scale := Vector2(zoom_level, zoom_level)
	
	pivot_offset = Vector2.ZERO
	var target_pos := target_screen_point - (limb_local_pos * target_scale)
	_animate_to(target_pos, target_scale)
	
	var subparts:= button.find_children("*", "TextureButton", false, false)
	if subparts.is_empty():
		_set_part_tint(button, SELECTED_TINT)
	else:
		_expand_subparts(button)
	_expand_subparts(button)

func _expand_subparts(parent_limb: TextureButton) -> void:
	var subparts := parent_limb.find_children("*", "TextureButton", false, false)
	if subparts.is_empty():
		return
	
	_active_parent_limb = parent_limb
	parent_limb.mouse_filter = Control.MOUSE_FILTER_IGNORE
	parent_limb.self_modulate.a = 0.0
	
	for part in subparts:
		if part is TextureButton:
			part.set_meta("locked_alpha", EXPANDED_SHADE)
			part.visible = true
			part.mouse_filter = Control.MOUSE_FILTER_STOP
			part.self_modulate = Color(1.0, 1.0, 1.0, EXPANDED_SHADE)
func _set_part_tint(part:TextureButton, color:Color) -> void:
	if part.material is ShaderMaterial:
		part.material.set_shader_parameter("tint_color", color)
		
func _highlight_selected_subpart(selected: TextureButton) -> void:
	if _active_parent_limb == null:
		return
	for part in _active_parent_limb.find_children("*", "TextureButton", false, false):
		if part is TextureButton:
			var is_selected := (part == selected)
			var target_alpha := SELECTED_SHADE if is_selected else EXPANDED_SHADE
			part.set_meta("locked_alpha", target_alpha)
			part.self_modulate.a = target_alpha
			_set_part_tint(part, SELECTED_TINT if is_selected else DEFAULT_TINT)

func _collapse_subparts() -> void:
	if _active_parent_limb == null:
		return
	
	for part in _active_parent_limb.find_children("*", "TextureButton", false, false):
		if part is TextureButton:
			part.visible = false
			part.remove_meta("locked_alpha")
			_set_part_tint(part, DEFAULT_TINT)
	
	_active_parent_limb.mouse_filter = Control.MOUSE_FILTER_STOP
	_active_parent_limb.self_modulate.a = 1.0
	_active_parent_limb = null

func reset_zoom() -> void:
	_collapse_subparts()
	if _focused_part != null:
		_set_part_tint(_focused_part, DEFAULT_TINT)
		_focused_part = null
	_animate_to(_default_pos, _default_scale)

func _animate_to(target_pos: Vector2, target_scale: Vector2) -> void:
	var tween := create_tween().set_parallel(true).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)
	tween.tween_property(self, "position", target_pos, zoom_duration)
	tween.tween_property(self, "scale", target_scale, zoom_duration)

func _input(event: InputEvent) -> void:
	if _focused_part != null:
		if event is InputEventKey and event.pressed and event.keycode == KEY_ESCAPE:
			reset_zoom()
		elif event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
			var hovered := get_viewport().gui_get_hovered_control()
			if hovered == null or not (hovered is TextureButton):
				reset_zoom()
