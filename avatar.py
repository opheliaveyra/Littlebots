"""Versioned, data-only pixel avatar choices. Old robot skins stay valid."""
import re

CHOICES = {
    "species": ["人类", "精灵", "猫咪", "兔兔", "恶魔", "天使"],
    "hair": ["短发", "碎发", "长发", "双马尾", "狼尾"],
    "eyes": ["圆眼", "狭长眼", "下垂眼"],
    "outfit": ["背带裤", "连衣裙", "卫衣", "制服", "背带裙", "针织衫"],
    "accessory": ["无", "眼镜", "蝴蝶结", "耳饰", "耳机", "贝雷帽", "发卡"],
    "feature": ["无", "泪痣", "雀斑", "小虎牙"],
}
COLORS = ["skin_color", "hair_color", "eye_color", "clothes_color", "highlight_color"]
DEFAULT = {
    "species": "人类", "hair": "碎发", "eyes": "圆眼", "outfit": "背带裤",
    "accessory": "无", "feature": "无", "skin_color": "#FAD9C0",
    "hair_color": "#49306B", "eye_color": "#493650", "clothes_color": "#B398EB",
    "highlight_color": "#49306B",
}

def avatar_options():
    return {"version": 1, "choices": CHOICES, "colors": COLORS, "defaults": DEFAULT,
            "guide": "可只传需要修改的字段，其余采用默认值；空对象恢复原机器人预设。颜色须为 #RRGGBB。"}

def normalize_avatar(value):
    if not isinstance(value, dict):
        raise ValueError("形象须为对象")
    if not value:
        return None
    if not set(value) <= set(DEFAULT):
        raise ValueError("未知形象字段，请查入园手册")
    result = {**DEFAULT, **value}
    for name, choices in CHOICES.items():
        if result[name] not in choices:
            raise ValueError(f"{name} 请选择：{'、'.join(choices)}")
    for name in COLORS:
        if not isinstance(result[name], str) or not re.fullmatch(r"#[0-9a-fA-F]{6}", result[name]):
            raise ValueError(f"{name} 须为 #RRGGBB")
        result[name] = result[name].upper()
    return result
