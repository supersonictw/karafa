import Vue from 'vue';
import Vuetify from 'vuetify';
import { shallowMount } from '@vue/test-utils';
import AboutView from '@/views/AboutView.vue';

Vue.use(Vuetify);

describe('AboutView.vue', () => {
  let vuetify;

  beforeEach(() => {
    vuetify = new Vuetify();
  });

  it('renders about page content', () => {
    const wrapper = shallowMount(AboutView, {
      vuetify,
    });
    expect(wrapper.text()).toContain('About Karafa');
    expect(wrapper.text()).toContain('Markdown note-taking application');
    expect(wrapper.text()).toContain('AES-256-GCM');
  });
});
