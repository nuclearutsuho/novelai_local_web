import pytest

from api_utils.novelai_payload_builder import V5_MEDIUM_NEGATIVE_PROMPT, build_novelai_payload, calculate_nai_cost
from conftest import PNG_BASE64


@pytest.mark.parametrize("studio_mode", [False, True])
@pytest.mark.parametrize("inpaint", [False, True])
def test_medium_uses_fixed_recipe_without_losing_edit_inputs(studio_mode, inpaint):
    source = {
        "model": "nai-diffusion-5-full-medium", "positivePrompt": "night forest", "negativePrompt": "旧草稿",
        "width": 832, "height": 1216, "steps": 45, "sampler": "k_euler",
        "promptGuidanceRescale": 0.75, "seed": 0,
        "characterPrompts": [{"prompt": "fox", "uc": "旧角色草稿", "center": {"x": 0.5, "y": 0.5}, "enabled": True}],
        "v4_negative_prompt_char_captions": [{"char_caption": "旧角色草稿", "centers": [{"x": 0.5, "y": 0.5}]}],
    }
    if inpaint:
        source.update(action=True, image=PNG_BASE64, mask=PNG_BASE64, inpaint_strength=0)
    result = build_novelai_payload(source, current_user="synthetic", user_total_amount=999, studio_mode=studio_mode)["data"]
    model = "nai-diffusion-5-full-medium"
    assert result["model"] == (f"{model}-inpainting" if inpaint else model)
    assert result["action"] == ("infill" if inpaint else "generate")
    params = result["parameters"]
    assert (params["steps"], params["sampler"], params["cfg_rescale"], params["seed"]) == (14, "k_euler_ancestral", 0, 0)
    assert params["negative_prompt"] == params["v4_negative_prompt"]["caption"]["base_caption"] == V5_MEDIUM_NEGATIVE_PROMPT
    assert params["characterPrompts"][0]["uc"] == params["v4_negative_prompt"]["caption"]["char_captions"][0]["char_caption"] == ""
    if inpaint:
        assert params["image"] == params["mask"] == PNG_BASE64
        assert params["inpaintImg2ImgStrength"] == 0


def test_medium_step_discount_keeps_v5_multiplier():
    assert calculate_nai_cost(1536, 1536, 14, model_name="nai-diffusion-5-full-medium") == 38
