import {describe,it,expect} from "vitest";
import {TimelineManager} from "../core/TimelineManager";

describe("one authoritative cinematic clock",()=>{
  it("freezes transition progress while paused and resumes without skipping",()=>{
    const manager=new TimelineManager();const state={value:0};
    manager.play(tl=>{tl.to(state,{value:100,duration:10,ease:"none"},0);});
    manager.step(3);expect(state.value).toBe(30);
    manager.setPaused(true);manager.step(4);expect(state.value).toBe(30);
    manager.setPaused(false);manager.step(2);expect(state.value).toBe(50);
    manager.dispose();
  });
  it("cancels an interrupted sequence without a stale completion callback",()=>{
    const manager=new TimelineManager();const state={value:0};let finished=0;
    manager.play(tl=>{tl.to(state,{value:100,duration:10,ease:"none"});},{onComplete:()=>finished++});
    manager.step(4);expect(state.value).toBe(40);
    manager.play(tl=>{tl.to(state,{value:0,duration:2,ease:"none"});});
    manager.step(2);expect(state.value).toBe(0);expect(finished).toBe(0);manager.dispose();
  });
  it("seeks, completes and resets the entire active cue deterministically",()=>{
    const manager=new TimelineManager();const state={value:0};let finished=0;
    manager.play(tl=>{tl.to(state,{value:190,duration:14,ease:"none"});},{onComplete:()=>finished++});
    manager.seek(0.5);expect(state.value).toBe(95);
    manager.completeImmediately();expect(state.value).toBe(190);expect(finished).toBe(1);
    manager.seek(0);expect(state.value).toBe(0);manager.dispose();
  });
});