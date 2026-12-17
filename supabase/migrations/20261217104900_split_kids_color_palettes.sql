begin;

update public.coloring_pages
set suggested_colors = array[
  '#C49A6C', '#7F8F5A', '#9D5E37', '#D7B56D', '#6FA8C5', '#F3E9D2',
  '#334155', '#A7C957', '#E6B566', '#C97C5D', '#8FAFC7', '#5D6A4F'
]
where story_key = 'david-and-lion';

update public.coloring_pages
set suggested_colors = array[
  '#4A90C2', '#76C7C0', '#6F4E37', '#6B8E4E', '#F2C14E', '#E76F51',
  '#F7F1DE', '#1F6F8B', '#A8DADC', '#D4A373', '#9C6644', '#A7C957'
]
where story_key = 'noah-and-ark';

update public.coloring_pages
set suggested_colors = array[
  '#D6B77A', '#C58B45', '#8A9A8B', '#6B7F9E', '#7B5B8E', '#F2E6C9',
  '#4D4438', '#B5651D', '#9AAE8D', '#C8B6A6', '#708090', '#E8C07D'
]
where story_key = 'daniel-and-lions';

update public.coloring_pages
set suggested_colors = array[
  '#287C8E', '#5BB9B1', '#1F4E79', '#E58B5A', '#D8C09A', '#8BAE72',
  '#F4EBDC', '#0B6E75', '#3A9D9A', '#7AC7C4', '#E9A66C', '#D5E6BE'
]
where story_key = 'jonah-and-great-fish';

commit;
