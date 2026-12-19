(window.COURSE = window.COURSE || {});
window.PROFILE_NAMES = { A: "小猫", B: "兔子" };
window.profileName = function (id) {
  return (window.PROFILE_NAMES && window.PROFILE_NAMES[id]) || ("档案 " + id);
};
window.COURSE.chapterOrder = ["ch1", "ch2", "ch3", "ch4", "ch5", "ch6", "ch7", "ch8"];
window.COURSE.midterm = {
  id: "midterm", title: "章节测试 1–3", short: "综合测试 1-3",
  intro: "第一至三章综合测试卷（42 题：单选 20、填空 8、判断 10、简答 4），题目与选项解析单独按卷面组织。"
};
