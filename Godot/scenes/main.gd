extends Control

@onready var body_map: BodyMap = $body_map
const TINT_SHADER_CODE := """
shader_type canvas_item;
uniform vec4 tint_color: source_color = vec4(0.0, 0.0, 0.0, 1.0);

void fragment(){
	vec4 tex = texture(TEXTURE, UV);
	COLOR = vec4(tint_color.rgb, tex.a * COLOR.a);
}
"""

func _ready() -> void:
	for child in body_map.find_children("*", "TextureButton", true, false):
		if child is TextureButton:
			_setup_body_part(child)
			child.self_modulate = Color(1.0, 1.0, 1.0, 1.0)
			child.pressed.connect(_on_body_part_pressed.bind(child))
			child.mouse_entered.connect(_on_part_hovered.bind(child, true))
			child.mouse_exited.connect(_on_part_hovered.bind(child, false))
	connect_to_react()

func _setup_body_part(button: TextureButton) -> void:
	if button.texture_normal:
		var mat := ShaderMaterial.new()
		var shader := Shader.new()
		shader.code = TINT_SHADER_CODE
		mat.shader = shader
		mat.set_shader_parameter("tint_color", Color(0.0, 0.0, 0.0, 1.0))
		button.material = mat
		var raw_img := button.texture_normal.get_image()
		var btn_size := Vector2i(button.size)
		if btn_size.x > 0 and btn_size.y > 0:
			var scale_ratio := minf(float(btn_size.x) / raw_img.get_width(), float(btn_size.y) / raw_img.get_height())
			var drawn_w := int(round(raw_img.get_width() * scale_ratio))
			var drawn_h := int(round(raw_img.get_height() * scale_ratio))
			raw_img.resize(drawn_w, drawn_h, Image.INTERPOLATE_NEAREST)
			
			
			var aligned_img := Image.create(btn_size.x, btn_size.y, false, raw_img.get_format())
			var offset := Vector2i((btn_size.x - drawn_w) / 2, (btn_size.y - drawn_h) / 2)
			aligned_img.blit_rect(raw_img, Rect2i(0, 0, drawn_w, drawn_h), offset)
			
			var bitmap := BitMap.new()
			bitmap.create_from_image_alpha(aligned_img)
			button.texture_click_mask = bitmap
			body_map.register_part_center(button, aligned_img)

func _on_part_hovered(button: TextureButton, is_hovered: bool) -> void:
	var base_alpha: float = button.get_meta("locked_alpha", 1.0)
	var target_alpha := maxf(base_alpha - 0.25, 0.25) if is_hovered else base_alpha
	button.self_modulate.a = target_alpha

func _on_body_part_pressed(button: TextureButton) -> void:
	body_map.toggle_focus(button)
	print("Clicked: ", button.name)
	$Label.text = "Clicked: " + button.name
	ReactBridge.send("BODY_PART_SELECTED", {"part": button.name})

func connect_to_react() -> void:
	ReactBridge.message_received.connect(receive_msg)

func receive_msg(type: String, payload: Variant) -> void:
	$Label.text = "%s\n%s" % [type, JSON.stringify(payload)]
