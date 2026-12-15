from pathlib import Path

from PIL import Image, ImageDraw


SIZE = 1024
TEAL = "#0F766E"
TEAL_LIGHT = "#2B978A"
WHITE = "#FFFFFF"
GOLD = "#F4B942"
GOLD_DARK = "#D38A18"


def build_icon() -> Image.Image:
    image = Image.new("RGBA", (SIZE, SIZE), TEAL)
    draw = ImageDraw.Draw(image)

    draw.line([(125, 812), (890, 187)], fill=TEAL_LIGHT, width=30)
    draw.rounded_rectangle((315, 270, 605, 805), radius=145, fill=WHITE, outline="#D6E4E0", width=14)
    draw.polygon([(417, 720), (502, 720), (665, 936), (350, 936)], fill=WHITE)
    draw.polygon([(423, 720), (496, 720), (548, 790), (376, 790)], fill="#D6E4E0")
    draw.ellipse((548, 118, 900, 470), fill=GOLD, outline=GOLD_DARK, width=14)

    for x, y in [(650, 215), (770, 215), (710, 285), (650, 355), (770, 355)]:
        draw.ellipse((x - 18, y - 18, x + 18, y + 18), fill=TEAL)

    return image


def main() -> None:
    assets = Path(__file__).resolve().parents[1] / "assets" / "images"
    icon = build_icon()
    for file_name in ["icon.png", "splash-icon.png", "favicon.png", "android-icon-foreground.png"]:
        icon.save(assets / file_name, "PNG")


if __name__ == "__main__":
    main()
