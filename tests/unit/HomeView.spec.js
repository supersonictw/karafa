import Vue from 'vue';
import Vuetify from 'vuetify';
import { shallowMount } from '@vue/test-utils';
import HomeView from '@/views/HomeView.vue';

Vue.use(Vuetify);

describe('HomeView.vue', () => {
  let vuetify;
  let mocks;

  beforeEach(() => {
    vuetify = new Vuetify();
    mocks = {
      $db: {
        table: jest.fn().mockReturnValue({
          each: jest.fn().mockImplementation((callback) => {
            const notes = [
              {
                uuid: '1',
                title: 'Older Note',
                content: 'Plain content 1',
                encrypted: false,
                updated_at: 1000,
              },
              {
                uuid: '2',
                title: 'Newest Note',
                content: 'Something else',
                encrypted: false,
                updated_at: 3000,
              },
              {
                uuid: '3',
                title: 'Secret Vault',
                content: 'v2:deadbeef:123456:abcdefsecret',
                encrypted: true,
                updated_at: 2000,
              },
            ];
            notes.forEach(callback);
            return Promise.resolve();
          }),
        }),
      },
    };
  });

  it('renders search bar', () => {
    const wrapper = shallowMount(HomeView, {
      vuetify,
      mocks,
      stubs: ['router-link'],
    });
    expect(wrapper.find('v-text-field-stub').exists()).toBe(true);
  });

  it('sorts notes in descending order by updated_at', async () => {
    const wrapper = shallowMount(HomeView, {
      vuetify,
      mocks,
      stubs: ['router-link'],
    });

    await wrapper.vm.$nextTick();
    await wrapper.vm.$nextTick();

    expect(wrapper.vm.notes.map((n) => n.uuid)).toEqual(['2', '3', '1']);
  });

  it('filters notes by search query without matching encrypted ciphertext', async () => {
    const wrapper = shallowMount(HomeView, {
      vuetify,
      mocks,
      stubs: ['router-link'],
    });

    await wrapper.vm.$nextTick();
    await wrapper.vm.$nextTick();

    await wrapper.setData({ search: 'Newest' });
    expect(wrapper.vm.filteredNotes.length).toBe(1);
    expect(wrapper.vm.filteredNotes[0].title).toBe('Newest Note');

    // Should NOT match raw ciphertext inside encrypted note
    await wrapper.setData({ search: 'deadbeef' });
    expect(wrapper.vm.filteredNotes.length).toBe(0);

    // Should still match encrypted note by title
    await wrapper.setData({ search: 'Vault' });
    expect(wrapper.vm.filteredNotes.length).toBe(1);
    expect(wrapper.vm.filteredNotes[0].uuid).toBe('3');
  });

  it('filters notes by encryption status', async () => {
    const wrapper = shallowMount(HomeView, {
      vuetify,
      mocks,
      stubs: ['router-link'],
    });

    await wrapper.vm.$nextTick();
    await wrapper.vm.$nextTick();

    await wrapper.setData({ filterMode: 'encrypted' });
    expect(wrapper.vm.filteredNotes.map((n) => n.uuid)).toEqual(['3']);

    await wrapper.setData({ filterMode: 'plain' });
    expect(wrapper.vm.filteredNotes.map((n) => n.uuid)).toEqual(['2', '1']);
  });
});
